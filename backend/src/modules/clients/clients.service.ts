import { Injectable, NotFoundException } from '@nestjs/common';
import type { TClient } from '../../common/types/client.js';
import { SalonRole } from '../../generated/prisma/client.js';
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
      ({
        masterNames,
        ...client
      }: TClientAccumulator): TClient => ({
        ...client,
        masterNames: [...masterNames].sort((a, b) => a.localeCompare(b, 'ru')),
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
    const bookings = await this.clientsRepository.findActiveBookings(
      membership.salonId,
      masterId,
    );

    return aggregateBookings(bookings);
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
