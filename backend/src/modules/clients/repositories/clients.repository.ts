import { Injectable } from '@nestjs/common';
import {
  BookingStatus,
  Prisma,
  type SalonRole,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

const CLIENT_BOOKING_SELECT = {
  clientName: true,
  clientPhone: true,
  clientEmail: true,
  serviceName: true,
  servicePrice: true,
  masterName: true,
  date: true,
  startTime: true,
} as const satisfies Prisma.BookingSelect;

export type TClientMembership = {
  id: string;
  salonId: string;
  role: SalonRole;
};

export type TClientBookingRow = Prisma.BookingGetPayload<{
  select: typeof CLIENT_BOOKING_SELECT;
}>;

@Injectable()
export class ClientsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findMembershipByUserId(
    userId: string,
  ): Promise<TClientMembership | null> {
    return this.prismaService.salonMembership.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        salonId: true,
        role: true,
      },
    });
  }

  async findActiveBookings(
    salonId: string,
    masterId?: string,
  ): Promise<TClientBookingRow[]> {
    return this.prismaService.booking.findMany({
      where: {
        salonId,
        ...(masterId ? { masterId } : {}),
        status: {
          notIn: [BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
        },
      },
      select: CLIENT_BOOKING_SELECT,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }
}
