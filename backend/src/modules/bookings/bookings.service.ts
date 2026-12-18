import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { TBooking } from '../../common/types/booking.js';
import {
  BookingStatus,
  SalonRole,
} from '../../generated/prisma/client.js';
import { isTimeAlignedToStep } from './booking-time.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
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

  async createBooking(
    userId: string,
    dto: CreateBookingDto,
  ): Promise<TBooking> {
    const membership = await this.getOwnerMembership(userId);
    if (!isValidDateString(dto.date)) {
      throw new BadRequestException('Укажите корректную дату записи!');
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

    return this.bookingsRepository.createBooking({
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
    });
  }

  async updateBooking(
    userId: string,
    bookingId: string,
    dto: UpdateBookingDto,
  ): Promise<TBooking> {
    const membership = await this.getOwnerMembership(userId);
    const booking = await this.bookingsRepository.findBooking(
      membership.salonId,
      bookingId,
    );
    if (!booking) {
      throw new NotFoundException('Запись не найдена!');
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
    const scheduleChanged =
      nextMasterId !== booking.masterId ||
      nextDate !== booking.date ||
      nextStartTime !== booking.startTime;
    const reactivating =
      !isActiveStatus(booking.status) && isActiveStatus(nextStatus);
    if (
      nextMasterId &&
      isActiveStatus(nextStatus) &&
      (scheduleChanged || reactivating)
    ) {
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

    return this.bookingsRepository.updateBooking(booking.id, {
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
    });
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
