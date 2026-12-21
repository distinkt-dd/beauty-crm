import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  TBookingWindow,
  TBookingWindowLimits,
  TMasterBookingWindowLimits,
} from '../../common/types/booking.js';
import { SalonRole } from '../../generated/prisma/client.js';
import {
  isDateTimeInPast,
  isTimeAlignedToStep,
  normalizeSalonTimezone,
} from './booking-time.js';
import { CreateBookingWindowDto } from './dto/create-booking-window.dto.js';
import { UpdateBookingWindowLimitsDto } from './dto/update-booking-window-limits.dto.js';
import { UpdateMasterWindowLimitsDto } from './dto/update-master-window-limits.dto.js';
import {
  BookingsRepository,
  type TBookingMembershipContext,
} from './repositories/bookings.repository.js';

const MONTH_FORMAT = /^\d{4}-(0[1-9]|1[0-2])$/;

function isValidDateString(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function getEffectiveLimits(
  membership: TBookingMembershipContext,
  globalMin = membership.salon.minBookingWindowsPerMonth,
  globalMax = membership.salon.maxBookingWindowsPerMonth,
): { min: number; max: number } {
  return {
    min: membership.minBookingWindowsPerMonth ?? globalMin,
    max: membership.maxBookingWindowsPerMonth ?? globalMax,
  };
}

function toMasterLimits(
  membership: TBookingMembershipContext,
): TMasterBookingWindowLimits {
  const effective = getEffectiveLimits(membership);
  return {
    masterId: membership.id,
    masterName: membership.user.name ?? membership.user.email,
    overrideMin: membership.minBookingWindowsPerMonth,
    overrideMax: membership.maxBookingWindowsPerMonth,
    effectiveMin: effective.min,
    effectiveMax: effective.max,
  };
}

@Injectable()
export class BookingWindowsService {
  constructor(private readonly bookingsRepository: BookingsRepository) {}

  async getBookingWindows(
    userId: string,
    filters: { month?: string; masterId?: string },
  ): Promise<TBookingWindow[]> {
    const membership = await this.getMembership(userId);
    const month = filters.month?.trim();
    if (month && !MONTH_FORMAT.test(month)) {
      throw new BadRequestException('Месяц должен быть в формате YYYY-MM!');
    }

    let targetMasterId: string | undefined;
    if (membership.role === SalonRole.MASTER) {
      if (filters.masterId && filters.masterId !== membership.id) {
        throw new ForbiddenException(
          'Недостаточно прав для просмотра чужих окон!',
        );
      }
      targetMasterId = membership.id;
    } else {
      targetMasterId = filters.masterId?.trim() || undefined;
      if (targetMasterId) {
        const master = await this.bookingsRepository.findMasterContext(
          membership.salonId,
          targetMasterId,
        );
        if (!master) {
          throw new NotFoundException('Мастер не найден!');
        }
      }
    }

    return this.bookingsRepository.findBookingWindows(membership.salonId, {
      month: month || undefined,
      masterId: targetMasterId,
    });
  }

  async createBookingWindow(
    userId: string,
    dto: CreateBookingWindowDto,
  ): Promise<TBookingWindow> {
    const membership = await this.getMembership(userId);
    if (!isValidDateString(dto.date)) {
      throw new BadRequestException('Укажите корректную дату окна!');
    }
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException(
        'Время окончания должно быть позже времени начала!',
      );
    }

    if (isDateTimeInPast(dto.date, dto.startTime, membership.salon.timezone)) {
      throw new BadRequestException(
        'Нельзя добавить окно на прошедшее время!',
      );
    }

    let targetMaster: TBookingMembershipContext;
    if (membership.role === SalonRole.MASTER) {
      if (dto.masterId && dto.masterId !== membership.id) {
        throw new ForbiddenException(
          'Недостаточно прав для управления чужими окнами!',
        );
      }
      targetMaster = membership;
    } else {
      if (!dto.masterId) {
        throw new BadRequestException('Выберите мастера!');
      }
      const master = await this.bookingsRepository.findMasterContext(
        membership.salonId,
        dto.masterId,
      );
      if (!master) {
        throw new NotFoundException('Мастер не найден!');
      }
      targetMaster = master;
    }

    const stepMinutes = targetMaster.salon.bookingStepMinutes;
    if (!isTimeAlignedToStep(dto.startTime, stepMinutes)) {
      throw new BadRequestException(
        `Время начала должно быть кратно шагу записи — ${stepMinutes} мин!`,
      );
    }
    if (!isTimeAlignedToStep(dto.endTime, stepMinutes)) {
      throw new BadRequestException(
        `Время окончания должно быть кратно шагу записи — ${stepMinutes} мин!`,
      );
    }

    const month = dto.date.slice(0, 7);
    const limits = getEffectiveLimits(targetMaster);
    const windowsCount = await this.bookingsRepository.countBookingWindowsInMonth(
      targetMaster.id,
      month,
    );
    if (windowsCount >= limits.max) {
      const masterName =
        targetMaster.user.name ?? targetMaster.user.email;
      throw new ConflictException(
        `Превышен максимум окон: не более ${limits.max} в месяц для мастера ${masterName}!`,
      );
    }

    const overlapping =
      await this.bookingsRepository.findOverlappingBookingWindow(
        targetMaster.id,
        dto.date,
        dto.startTime,
        dto.endTime,
      );
    if (overlapping) {
      throw new ConflictException(
        'Это окно пересекается с уже добавленным окном мастера!',
      );
    }

    return this.bookingsRepository.createBookingWindow({
      salonId: membership.salonId,
      masterId: targetMaster.id,
      date: dto.date,
      startTime: dto.startTime,
      endTime: dto.endTime,
    }, userId);
  }

  async deleteBookingWindow(
    userId: string,
    windowId: string,
  ): Promise<void> {
    const membership = await this.getMembership(userId);
    const window = await this.bookingsRepository.findBookingWindow(
      membership.salonId,
      windowId,
    );
    if (!window) {
      throw new NotFoundException('Окно записи не найдено!');
    }
    if (
      membership.role === SalonRole.MASTER &&
      window.masterId !== membership.id
    ) {
      throw new ForbiddenException(
        'Недостаточно прав для удаления чужого окна!',
      );
    }

    const targetMaster =
      membership.role === SalonRole.MASTER
        ? membership
        : await this.bookingsRepository.findMasterContext(
            membership.salonId,
            window.masterId,
          );
    if (!targetMaster) {
      throw new NotFoundException('Мастер не найден!');
    }

    const month = window.date.slice(0, 7);
    const windowsCount = await this.bookingsRepository.countBookingWindowsInMonth(
      targetMaster.id,
      month,
    );
    const limits = getEffectiveLimits(targetMaster);
    if (windowsCount - 1 < limits.min) {
      throw new ConflictException(
        `Нельзя удалить окно: минимальное количество окон в месяц — ${limits.min}!`,
      );
    }

    const deleted = await this.bookingsRepository.deleteBookingWindow(
      membership.salonId,
      window.id,
      userId,
    );
    if (!deleted) {
      throw new NotFoundException('Окно записи не найдено!');
    }
  }

  async getBookingWindowLimits(userId: string): Promise<TBookingWindowLimits> {
    const membership = await this.getMembership(userId);
    const masters =
      membership.role === SalonRole.OWNER
        ? await this.bookingsRepository.findMastersContext(membership.salonId)
        : [membership];

    return {
      role: membership.role,
      globalMin: membership.salon.minBookingWindowsPerMonth,
      globalMax: membership.salon.maxBookingWindowsPerMonth,
      bookingStepMinutes: membership.salon.bookingStepMinutes,
      timezone: membership.salon.timezone,
      masters: masters.map(toMasterLimits),
    };
  }

  async updateGlobalBookingWindowLimits(
    userId: string,
    dto: UpdateBookingWindowLimitsDto,
  ): Promise<TBookingWindowLimits> {
    const membership = await this.getOwnerMembership(userId);
    if (dto.minWindowsPerMonth > dto.maxWindowsPerMonth) {
      throw new BadRequestException(
        'Минимальное количество окон не может быть больше максимального!',
      );
    }

    const masters = await this.bookingsRepository.findMastersContext(
      membership.salonId,
    );
    for (const master of masters) {
      const effective = getEffectiveLimits(
        master,
        dto.minWindowsPerMonth,
        dto.maxWindowsPerMonth,
      );
      if (effective.min > effective.max) {
        const masterName = master.user.name ?? master.user.email;
        throw new BadRequestException(
          `Новые глобальные лимиты конфликтуют с настройками мастера ${masterName}!`,
        );
      }
    }

    const timezone = dto.timezone === undefined ? undefined : normalizeSalonTimezone(dto.timezone);
    if (timezone === null) {
      throw new BadRequestException('Укажите действительный часовой пояс IANA, например Asia/Yekaterinburg!');
    }

    await this.bookingsRepository.updateSalonWindowLimits(
      membership.salonId,
      {
        minBookingWindowsPerMonth: dto.minWindowsPerMonth,
        maxBookingWindowsPerMonth: dto.maxWindowsPerMonth,
        ...(timezone !== undefined ? { timezone } : {}),
        ...(dto.bookingStepMinutes !== undefined
          ? { bookingStepMinutes: dto.bookingStepMinutes }
          : {}),
      },
      userId,
    );
    return this.getBookingWindowLimits(userId);
  }

  async updateMasterBookingWindowLimits(
    userId: string,
    masterId: string,
    dto: UpdateMasterWindowLimitsDto,
  ): Promise<TBookingWindowLimits> {
    const membership = await this.getOwnerMembership(userId);
    const master = await this.bookingsRepository.findMasterContext(
      membership.salonId,
      masterId,
    );
    if (!master) {
      throw new NotFoundException('Мастер не найден!');
    }
    if (
      dto.minWindowsPerMonth === undefined &&
      dto.maxWindowsPerMonth === undefined
    ) {
      throw new BadRequestException(
        'Укажите данные для обновления лимитов мастера!',
      );
    }

    const nextMin =
      dto.minWindowsPerMonth !== undefined
        ? dto.minWindowsPerMonth
        : master.minBookingWindowsPerMonth;
    const nextMax =
      dto.maxWindowsPerMonth !== undefined
        ? dto.maxWindowsPerMonth
        : master.maxBookingWindowsPerMonth;
    const effectiveMin =
      nextMin ?? master.salon.minBookingWindowsPerMonth;
    const effectiveMax =
      nextMax ?? master.salon.maxBookingWindowsPerMonth;
    if (effectiveMin > effectiveMax) {
      throw new BadRequestException(
        'Минимальное количество окон не может быть больше максимального!',
      );
    }

    await this.bookingsRepository.updateMasterWindowLimits(master.id, {
      minBookingWindowsPerMonth: nextMin,
      maxBookingWindowsPerMonth: nextMax,
    }, membership.salonId, userId);
    return this.getBookingWindowLimits(userId);
  }

  private async getMembership(
    userId: string,
  ): Promise<TBookingMembershipContext> {
    const membership =
      await this.bookingsRepository.findMembershipContextByUserId(userId);
    if (!membership) {
      throw new NotFoundException(
        'Салон не найден! Сначала настройте профиль!',
      );
    }
    return membership;
  }

  private async getOwnerMembership(
    userId: string,
  ): Promise<TBookingMembershipContext> {
    const membership = await this.getMembership(userId);
    if (membership.role !== SalonRole.OWNER) {
      throw new ForbiddenException(
        'Недостаточно прав для управления лимитами окон!',
      );
    }
    return membership;
  }
}
