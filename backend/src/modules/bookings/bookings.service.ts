import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { TBooking } from '../../common/types/booking.js';
import type {
  TPublicBooking,
  TPublicSalon,
  TPublicSchedule,
} from '../../common/types/public-booking.js';
import {
  BookingStatus,
  Prisma,
  SalonRole,
} from '../../generated/prisma/client.js';
import { normalizePhone } from '../auth/dto/registration-user.dto.js';
import { assertBookingStatusTransition, canPublicChangeBooking } from './booking-status.js';
import {
  isDateTimeInPast,
  isTimeAlignedToStep,
} from './booking-time.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { CreatePublicBookingDto } from './dto/create-public-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { UpdatePublicBookingDto } from './dto/update-public-booking.dto.js';
import {
  BookingsRepository,
  type TBookingMembershipContext,
} from './repositories/bookings.repository.js';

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

function isActiveStatus(status: BookingStatus): boolean {
  return (
    status !== BookingStatus.CANCELLED && status !== BookingStatus.NO_SHOW
  );
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

const PHONE_FORMAT = /^\+7\d{10}$/;

function normalizePublicPhone(value: unknown): string {
  const normalized = normalizePhone(value);
  if (typeof normalized !== 'string' || !PHONE_FORMAT.test(normalized)) {
    throw new BadRequestException(
      'Телефон должен быть указан в формате +7XXXXXXXXXX!',
    );
  }
  return normalized;
}

@Injectable()
export class BookingsService {
  constructor(private readonly bookingsRepository: BookingsRepository) {}

  async getBookings(userId: string): Promise<TBooking[]> {
    const membership = await this.getMembership(userId);
    const masterId =
      membership.role === SalonRole.MASTER ? membership.id : undefined;
    return this.bookingsRepository.findBookings(
      membership.salonId,
      masterId,
    );
  }

  async getBookingStatusHistory(userId: string, bookingId: string) {
    const membership = await this.getOwnerMembership(userId);
    if (!await this.bookingsRepository.findBooking(membership.salonId, bookingId)) {
      throw new NotFoundException('Запись не найдена');
    }
    return this.bookingsRepository.findBookingStatusHistory(membership.salonId, bookingId);
  }

  async getAuditLog(userId: string) {
    const membership = await this.getOwnerMembership(userId);
    return this.bookingsRepository.findAuditLog(membership.salonId);
  }

  async createBooking(
    userId: string,
    dto: CreateBookingDto,
  ): Promise<TBooking> {
    const membership = await this.getOwnerMembership(userId);
    if (!isValidDateString(dto.date)) {
      throw new BadRequestException('Укажите корректную дату записи!');
    }

    if (isDateTimeInPast(dto.date, dto.startTime)) {
      throw new BadRequestException(
        'Нельзя записаться на прошедшее время!',
      );
    }

    const service = await this.bookingsRepository.findService(
      membership.salonId,
      dto.serviceId,
    );
    if (!service) {
      throw new NotFoundException('Услуга не найдена!');
    }
    const master = await this.bookingsRepository.findMaster(
      membership.salonId,
      dto.masterId,
    );
    if (!master) {
      throw new NotFoundException('Мастер не найден!');
    }

    const stepMinutes = membership.salon.bookingStepMinutes;
    if (!isTimeAlignedToStep(dto.startTime, stepMinutes)) {
      throw new BadRequestException(
        `Время записи должно быть кратно шагу записи — ${stepMinutes} мин!`,
      );
    }

    const availableWindow =
      await this.bookingsRepository.findBookingWindowForTime(
        master.id,
        dto.date,
        dto.startTime,
      );
    if (!availableWindow) {
      throw new ConflictException(
        'У мастера нет окна записи на выбранные дату и время!',
      );
    }

    const status = dto.status ?? BookingStatus.CREATED;
    if (isActiveStatus(status)) {
      const conflict = await this.bookingsRepository.findBookingConflict(
        membership.salonId,
        master.id,
        dto.date,
        dto.startTime,
      );
      if (conflict) {
        throw new ConflictException(
          'У мастера уже есть запись на это время!',
        );
      }
    }

    return this.saveBooking(() =>
      this.bookingsRepository.createBooking({
        salonId: membership.salonId,
        clientName: dto.clientName,
        clientPhone: dto.clientPhone,
        clientEmail: normalizeOptionalText(dto.clientEmail),
        serviceId: service.id,
        serviceName: service.name,
        servicePrice: service.price,
        masterId: master.id,
        masterName: master.name,
        date: dto.date,
        startTime: dto.startTime,
        wishes: normalizeOptionalText(dto.wishes),
        status,
      }, userId),
    );
  }

  async updateBooking(
    userId: string,
    bookingId: string,
    dto: UpdateBookingDto,
  ): Promise<TBooking> {
    const membership = await this.getMembership(userId);
    const booking = await this.bookingsRepository.findBooking(
      membership.salonId,
      bookingId,
    );
    if (!booking) {
      throw new NotFoundException('Запись не найдена!');
    }

    if (membership.role === SalonRole.MASTER) {
      if (booking.masterId !== membership.id) {
        throw new ForbiddenException(
          'Недостаточно прав для изменения чужой записи!',
        );
      }
      const hasForbiddenChanges =
        dto.clientName !== undefined ||
        dto.clientPhone !== undefined ||
        dto.clientEmail !== undefined ||
        dto.serviceId !== undefined ||
        dto.masterId !== undefined ||
        dto.wishes !== undefined;
      if (hasForbiddenChanges) {
        throw new ForbiddenException(
          'Мастер может только подтвердить, перенести или отменить запись!',
        );
      }
      if (
        dto.status !== undefined &&
        dto.status !== BookingStatus.CONFIRMED &&
        dto.status !== BookingStatus.CANCELLED &&
        dto.status !== BookingStatus.NO_SHOW
      ) {
        throw new ForbiddenException(
          'Мастер может только подтвердить, перенести, отменить запись или отметить неявку!',
        );
      }
    }

    const hasChanges =
      dto.clientName !== undefined ||
      dto.clientPhone !== undefined ||
      dto.clientEmail !== undefined ||
      dto.serviceId !== undefined ||
      dto.masterId !== undefined ||
      dto.date !== undefined ||
      dto.startTime !== undefined ||
      dto.wishes !== undefined ||
      dto.status !== undefined;
    if (!hasChanges) {
      throw new BadRequestException('Укажите данные для обновления записи!');
    }
    if (dto.date !== undefined && !isValidDateString(dto.date)) {
      throw new BadRequestException('Укажите корректную дату записи!');
    }

    const service =
      dto.serviceId !== undefined
        ? await this.bookingsRepository.findService(
            membership.salonId,
            dto.serviceId,
          )
        : null;
    if (dto.serviceId !== undefined && !service) {
      throw new NotFoundException('Услуга не найдена!');
    }

    const master =
      dto.masterId !== undefined
        ? await this.bookingsRepository.findMaster(
            membership.salonId,
            dto.masterId,
          )
        : null;
    if (dto.masterId !== undefined && !master) {
      throw new NotFoundException('Мастер не найден!');
    }

    const nextMasterId = master?.id ?? booking.masterId;
    const nextDate = dto.date ?? booking.date;
    const nextStartTime = dto.startTime ?? booking.startTime;
    const nextStatus = dto.status ?? booking.status;
    assertBookingStatusTransition(booking.status, nextStatus);
    const scheduleChanged =
      nextMasterId !== booking.masterId ||
      nextDate !== booking.date ||
      nextStartTime !== booking.startTime;
    if (scheduleChanged && !canPublicChangeBooking(booking.status)) {
      throw new BadRequestException('Нельзя перенести завершённую, отменённую запись или неявку');
    }
    const reactivating =
      !isActiveStatus(booking.status) && isActiveStatus(nextStatus);
    if (
      nextMasterId &&
      isActiveStatus(nextStatus) &&
      (scheduleChanged || reactivating)
    ) {
      if (isDateTimeInPast(nextDate, nextStartTime)) {
        throw new BadRequestException(
          'Нельзя записаться на прошедшее время!',
        );
      }
      const stepMinutes = membership.salon.bookingStepMinutes;
      if (!isTimeAlignedToStep(nextStartTime, stepMinutes)) {
        throw new BadRequestException(
          `Время записи должно быть кратно шагу записи — ${stepMinutes} мин!`,
        );
      }
      const availableWindow =
        await this.bookingsRepository.findBookingWindowForTime(
          nextMasterId,
          nextDate,
          nextStartTime,
        );
      if (!availableWindow) {
        throw new ConflictException(
          'У мастера нет окна записи на выбранные дату и время!',
        );
      }
    }
    if (
      nextMasterId &&
      isActiveStatus(nextStatus) &&
      (scheduleChanged || dto.status !== undefined)
    ) {
      const conflict = await this.bookingsRepository.findBookingConflict(
        membership.salonId,
        nextMasterId,
        nextDate,
        nextStartTime,
        booking.id,
      );
      if (conflict) {
        throw new ConflictException(
          'У мастера уже есть запись на это время!',
        );
      }
    }

    return this.saveBooking(() =>
      this.bookingsRepository.updateBooking(booking.id, {
        ...(dto.clientName !== undefined
          ? { clientName: dto.clientName }
          : {}),
        ...(dto.clientPhone !== undefined
          ? { clientPhone: dto.clientPhone }
          : {}),
        ...(dto.clientEmail !== undefined
          ? { clientEmail: normalizeOptionalText(dto.clientEmail) }
          : {}),
        ...(service
          ? {
              serviceId: service.id,
              serviceName: service.name,
              servicePrice: service.price,
            }
          : {}),
        ...(master
          ? {
              masterId: master.id,
              masterName: master.name,
            }
          : {}),
        ...(dto.date !== undefined ? { date: dto.date } : {}),
        ...(dto.startTime !== undefined
          ? { startTime: dto.startTime }
          : {}),
        ...(dto.wishes !== undefined
          ? { wishes: normalizeOptionalText(dto.wishes) }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      }, booking, userId),
    );
  }

  async getPublicSalon(slug: string): Promise<TPublicSalon> {
    const salon = await this.bookingsRepository.findPublicSalonBySlug(slug);
    if (!salon) {
      throw new NotFoundException('Салон не найден!');
    }
    return salon;
  }

  async getPublicSchedule(
    slug: string,
    masterId?: string,
  ): Promise<TPublicSchedule> {
    const salon = await this.bookingsRepository.findSalonBySlug(slug);
    if (!salon) {
      throw new NotFoundException('Салон не найден!');
    }

    const targetMasterId = masterId?.trim() || undefined;
    if (targetMasterId) {
      const master = await this.bookingsRepository.findMaster(
        salon.id,
        targetMasterId,
      );
      if (!master) {
        throw new NotFoundException('Мастер не найден!');
      }
    }

    const schedule = await this.bookingsRepository.findPublicSchedule(
      salon.id,
      targetMasterId,
    );
    return {
      stepMinutes: salon.bookingStepMinutes,
      ...schedule,
    };
  }

  async getPublicClientBookings(
    slug: string,
    phone: unknown,
  ): Promise<TPublicBooking[]> {
    const clientPhone = normalizePublicPhone(phone);
    const salon = await this.bookingsRepository.findSalonBySlug(slug);
    if (!salon) {
      throw new NotFoundException('Салон не найден!');
    }
    return this.bookingsRepository.findBookingsByPhone(
      salon.id,
      clientPhone,
    );
  }

  async createPublicBooking(
    slug: string,
    dto: CreatePublicBookingDto,
  ): Promise<TPublicBooking> {
    const salon = await this.bookingsRepository.findSalonBySlug(slug);
    if (!salon) {
      throw new NotFoundException('Салон не найден!');
    }
    if (!isValidDateString(dto.date)) {
      throw new BadRequestException('Укажите корректную дату записи!');
    }

    const service = await this.bookingsRepository.findService(
      salon.id,
      dto.serviceId,
    );
    if (!service) {
      throw new NotFoundException('Услуга не найдена!');
    }
    const master = await this.bookingsRepository.findMaster(
      salon.id,
      dto.masterId,
    );
    if (!master) {
      throw new NotFoundException('Мастер не найден!');
    }

    await this.ensureSlotAvailable({
      salonId: salon.id,
      stepMinutes: salon.bookingStepMinutes,
      masterId: master.id,
      date: dto.date,
      startTime: dto.startTime,
    });

    return this.saveBooking(() =>
      this.bookingsRepository.createBooking({
        salonId: salon.id,
        clientName: dto.clientName,
        clientPhone: normalizePublicPhone(dto.clientPhone),
        clientEmail: normalizeOptionalText(dto.clientEmail),
        serviceId: service.id,
        serviceName: service.name,
        servicePrice: service.price,
        masterId: master.id,
        masterName: master.name,
        date: dto.date,
        startTime: dto.startTime,
        wishes: normalizeOptionalText(dto.wishes),
        status: BookingStatus.CREATED,
      }, null),
    );
  }

  async updatePublicBooking(
    slug: string,
    bookingId: string,
    dto: UpdatePublicBookingDto,
  ): Promise<TPublicBooking> {
    const salon = await this.bookingsRepository.findSalonBySlug(slug);
    if (!salon) {
      throw new NotFoundException('Салон не найден!');
    }
    const clientPhone = normalizePublicPhone(dto.clientPhone);
    const booking = await this.bookingsRepository.findBooking(
      salon.id,
      bookingId,
    );
    if (!booking || booking.clientPhone !== clientPhone) {
      throw new NotFoundException('Запись не найдена!');
    }
    if (!canPublicChangeBooking(booking.status)) {
      throw new ConflictException(
        'Нельзя изменить отменённую или завершённую запись!',
      );
    }

    if (dto.status === BookingStatus.CANCELLED) {
      return this.saveBooking(() =>
        this.bookingsRepository.updateBooking(booking.id, {
          status: BookingStatus.CANCELLED,
        }, booking, null),
      );
    }

    const hasScheduleChanges =
      dto.date !== undefined ||
      dto.startTime !== undefined ||
      dto.masterId !== undefined;
    if (!hasScheduleChanges) {
      throw new BadRequestException('Укажите новую дату и время записи!');
    }

    const nextDate = dto.date ?? booking.date;
    if (!isValidDateString(nextDate)) {
      throw new BadRequestException('Укажите корректную дату записи!');
    }
    const nextStartTime = dto.startTime ?? booking.startTime;

    const master =
      dto.masterId !== undefined
        ? await this.bookingsRepository.findMaster(salon.id, dto.masterId)
        : null;
    if (dto.masterId !== undefined && !master) {
      throw new NotFoundException('Мастер не найден!');
    }
    const nextMasterId = master?.id ?? booking.masterId;
    if (!nextMasterId) {
      throw new BadRequestException('Выберите мастера!');
    }

    await this.ensureSlotAvailable({
      salonId: salon.id,
      stepMinutes: salon.bookingStepMinutes,
      masterId: nextMasterId,
      date: nextDate,
      startTime: nextStartTime,
      excludeBookingId: booking.id,
    });

    return this.saveBooking(() =>
      this.bookingsRepository.updateBooking(booking.id, {
        ...(master
          ? { masterId: master.id, masterName: master.name }
          : {}),
        date: nextDate,
        startTime: nextStartTime,
      }, booking, null),
    );
  }

  private async saveBooking<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'У мастера уже есть запись на это время!',
        );
      }
      throw error;
    }
  }

  private async ensureSlotAvailable(params: {
    salonId: string;
    stepMinutes: number;
    masterId: string;
    date: string;
    startTime: string;
    excludeBookingId?: string;
  }): Promise<void> {
    const {
      salonId,
      stepMinutes,
      masterId,
      date,
      startTime,
      excludeBookingId,
    } = params;
    if (isDateTimeInPast(date, startTime)) {
      throw new BadRequestException(
        'Нельзя записаться на прошедшее время!',
      );
    }
    if (!isTimeAlignedToStep(startTime, stepMinutes)) {
      throw new BadRequestException(
        `Время записи должно быть кратно шагу записи — ${stepMinutes} мин!`,
      );
    }
    const availableWindow =
      await this.bookingsRepository.findBookingWindowForTime(
        masterId,
        date,
        startTime,
      );
    if (!availableWindow) {
      throw new ConflictException(
        'У мастера нет окна записи на выбранные дату и время!',
      );
    }
    const conflict = await this.bookingsRepository.findBookingConflict(
      salonId,
      masterId,
      date,
      startTime,
      excludeBookingId,
    );
    if (conflict) {
      throw new ConflictException('У мастера уже есть запись на это время!');
    }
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
        'Недостаточно прав для управления записями!',
      );
    }
    return membership;
  }
}
