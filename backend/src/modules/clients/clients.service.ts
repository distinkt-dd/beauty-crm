import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  TClient,
  TClientDetail,
} from '../../common/types/client.js';
import { BookingStatus, SalonRole } from '../../generated/prisma/client.js';
import { normalizePhone } from '../auth/dto/registration-user.dto.js';
import { UpdateClientNoteDto } from './dto/update-client-note.dto.js';
import {
  ClientsRepository,
  type TClientBookingRow,
  type TClientMembership,
} from './repositories/clients.repository.js';

type TClientAccumulator = {
  clientPhone: string;
  clientName: string;
  clientEmail: string | null;
  visitsCount: number;
  totalSpent: number;
  firstVisitDate: string;
  lastVisitDate: string;
  lastVisitTime: string;
  lastServiceName: string;
  lastMasterName: string;
  masterNames: Set<string>;
};

const PHONE_FORMAT = /^\+7\d{10}$/;

function normalizeClientPhone(value: unknown): string {
  const normalized = normalizePhone(value);
  if (typeof normalized !== 'string' || !PHONE_FORMAT.test(normalized)) {
    throw new BadRequestException(
      'Телефон должен быть указан в формате +7XXXXXXXXXX!',
    );
  }
  return normalized;
}

function isActiveStatus(status: TClientBookingRow['status']): boolean {
  return (
    status !== BookingStatus.CANCELLED && status !== BookingStatus.NO_SHOW
  );
}

function isLaterVisit(
  date: string,
  startTime: string,
  currentDate: string,
  currentTime: string,
): boolean {
  if (date !== currentDate) {
    return date > currentDate;
  }
  return startTime > currentTime;
}

function aggregateBooking(
  accumulator: TClientAccumulator,
  booking: TClientBookingRow,
): void {
  accumulator.visitsCount += 1;
  accumulator.totalSpent += booking.servicePrice;
  accumulator.masterNames.add(booking.masterName);

  if (booking.date < accumulator.firstVisitDate) {
    accumulator.firstVisitDate = booking.date;
  }

  if (
    isLaterVisit(
      booking.date,
      booking.startTime,
      accumulator.lastVisitDate,
      accumulator.lastVisitTime,
    )
  ) {
    accumulator.lastVisitDate = booking.date;
    accumulator.lastVisitTime = booking.startTime;
    accumulator.lastServiceName = booking.serviceName;
    accumulator.lastMasterName = booking.masterName;
    accumulator.clientName = booking.clientName;
  }

  if (booking.clientEmail) {
    accumulator.clientEmail = booking.clientEmail;
  }
}

function aggregateBookings(bookings: TClientBookingRow[]): TClient[] {
  const clientsByPhone = new Map<string, TClientAccumulator>();

  for (const booking of bookings) {
    const key = booking.clientPhone.trim();
    const existing = clientsByPhone.get(key);
    if (existing) {
      aggregateBooking(existing, booking);
      continue;
    }

    const accumulator: TClientAccumulator = {
      clientPhone: key,
      clientName: booking.clientName,
      clientEmail: booking.clientEmail,
      visitsCount: 0,
      totalSpent: 0,
      firstVisitDate: booking.date,
      lastVisitDate: booking.date,
      lastVisitTime: booking.startTime,
      lastServiceName: booking.serviceName,
      lastMasterName: booking.masterName,
      masterNames: new Set<string>(),
    };
    aggregateBooking(accumulator, booking);
    clientsByPhone.set(key, accumulator);
  }

  return [...clientsByPhone.values()]
    .map(
      ({ masterNames, ...client }: TClientAccumulator): TClient => ({
        ...client,
        notes: null,
        masterNames: [...masterNames].sort((a, b) =>
          a.localeCompare(b, 'ru'),
        ),
      }),
    )
    .sort((a, b) => {
      if (a.lastVisitDate !== b.lastVisitDate) {
        return b.lastVisitDate.localeCompare(a.lastVisitDate);
      }
      if (a.lastVisitTime !== b.lastVisitTime) {
        return b.lastVisitTime.localeCompare(a.lastVisitTime);
      }
      return a.clientName.localeCompare(b.clientName, 'ru');
    });
}

@Injectable()
export class ClientsService {
  constructor(private readonly clientsRepository: ClientsRepository) {}

  async getClients(userId: string): Promise<TClient[]> {
    const membership = await this.getMembership(userId);
    const masterId =
      membership.role === SalonRole.MASTER ? membership.id : undefined;
    const [bookings, notes] = await Promise.all([
      this.clientsRepository.findActiveBookings(
        membership.salonId,
        masterId,
      ),
      this.clientsRepository.findNotes(membership.salonId),
    ]);
    const notesByPhone = new Map(
      notes.map(note => [note.clientPhone, note.notes]),
    );
    const clients = aggregateBookings(bookings);
    if (clients.some(client => notesByPhone.get(client.clientPhone))) {
      await this.clientsRepository.recordNoteRead(membership.salonId, userId);
    }

    return clients.map(client => ({
      ...client,
      notes: notesByPhone.get(client.clientPhone) ?? null,
    }));
  }

  async getClientDetail(
    userId: string,
    rawPhone: string,
  ): Promise<TClientDetail> {
    const membership = await this.getMembership(userId);
    const clientPhone = normalizeClientPhone(rawPhone);
    const masterId =
      membership.role === SalonRole.MASTER ? membership.id : undefined;
    const [bookings, note] = await Promise.all([
      this.clientsRepository.findClientBookings(
        membership.salonId,
        clientPhone,
        masterId,
      ),
      this.clientsRepository.findClientNote(
        membership.salonId,
        clientPhone,
      ),
    ]);
    if (bookings.length === 0) {
      throw new NotFoundException('Клиент не найден!');
    }

    if (note?.notes) {
      await this.clientsRepository.recordNoteRead(membership.salonId, userId, note.id);
    }
    return this.buildClientDetail(
      clientPhone,
      bookings,
      note?.notes ?? null,
    );
  }

  async updateClientNote(
    userId: string,
    rawPhone: string,
    dto: UpdateClientNoteDto,
  ): Promise<TClientDetail> {
    const membership = await this.getMembership(userId);
    const clientPhone = normalizeClientPhone(rawPhone);
    const masterId =
      membership.role === SalonRole.MASTER ? membership.id : undefined;
    const existingBookings =
      await this.clientsRepository.findClientBookings(
        membership.salonId,
        clientPhone,
        masterId,
      );
    if (existingBookings.length === 0) {
      throw new NotFoundException('Клиент не найден!');
    }
    if (dto.notes === undefined) {
      throw new BadRequestException('Укажите данные для обновления!');
    }

    await this.clientsRepository.upsertClientNote(
      membership.salonId,
      clientPhone,
      dto.notes?.trim() || null,
      userId,
    );
    return this.getClientDetail(userId, clientPhone);
  }

  private buildClientDetail(
    clientPhone: string,
    bookings: TClientBookingRow[],
    notes: string | null,
  ): TClientDetail {
    const activeBookings = bookings.filter(booking =>
      isActiveStatus(booking.status),
    );
    const summary =
      aggregateBookings(activeBookings)[0] ??
      this.buildFallbackSummary(clientPhone, bookings[0]);

    return {
      ...summary,
      clientPhone,
      notes,
      bookings: bookings.map(booking => ({
        id: booking.id,
        serviceName: booking.serviceName,
        servicePrice: booking.servicePrice,
        masterName: booking.masterName,
        date: booking.date,
        startTime: booking.startTime,
        wishes: booking.wishes,
        status: booking.status,
      })),
    };
  }

  private buildFallbackSummary(
    clientPhone: string,
    booking: TClientBookingRow,
  ): TClient {
    return {
      clientPhone,
      clientName: booking.clientName,
      clientEmail: booking.clientEmail,
      notes: null,
      visitsCount: 0,
      lastVisitDate: booking.date,
      lastVisitTime: booking.startTime,
      firstVisitDate: booking.date,
      totalSpent: 0,
      lastServiceName: booking.serviceName,
      lastMasterName: booking.masterName,
      masterNames: [booking.masterName],
    };
  }

  private async getMembership(userId: string): Promise<TClientMembership> {
    const membership =
      await this.clientsRepository.findMembershipByUserId(userId);
    if (!membership) {
      throw new NotFoundException(
        'Салон не найден! Сначала настройте профиль!',
      );
    }
    return membership;
  }
}
