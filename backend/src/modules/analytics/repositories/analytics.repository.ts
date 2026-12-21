import { Injectable } from '@nestjs/common';
import {
  BookingStatus,
  Prisma,
  SalonRole,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

const ANALYTICS_BOOKING_SELECT = {
  id: true,
  clientName: true,
  clientPhone: true,
  serviceName: true,
  servicePrice: true,
  serviceDurationMinutes: true,
  masterId: true,
  masterName: true,
  date: true,
  startTime: true,
  status: true,
} as const satisfies Prisma.BookingSelect;

const ANALYTICS_WINDOW_SELECT = {
  id: true,
  masterId: true,
  date: true,
  startTime: true,
  endTime: true,
} as const satisfies Prisma.BookingWindowSelect;

const MEMBERSHIP_CONTEXT_SELECT = {
  id: true,
  salonId: true,
  role: true,
  user: {
    select: {
      name: true,
      email: true,
    },
  },
  salon: {
    select: {
      id: true,
      name: true,
      bookingStepMinutes: true,
      timezone: true,
    },
  },
} as const satisfies Prisma.SalonMembershipSelect;

const MASTER_SELECT = {
  id: true,
  user: {
    select: {
      name: true,
      email: true,
    },
  },
} as const satisfies Prisma.SalonMembershipSelect;

export type TAnalyticsBookingRow = Prisma.BookingGetPayload<{
  select: typeof ANALYTICS_BOOKING_SELECT;
}>;

export type TAnalyticsWindowRow = Prisma.BookingWindowGetPayload<{
  select: typeof ANALYTICS_WINDOW_SELECT;
}>;

export type TAnalyticsMembershipContext = Prisma.SalonMembershipGetPayload<{
  select: typeof MEMBERSHIP_CONTEXT_SELECT;
}>;

export type TAnalyticsMasterRow = Prisma.SalonMembershipGetPayload<{
  select: typeof MASTER_SELECT;
}>;

export type TAnalyticsFirstVisitRow = {
  clientPhone: string;
  firstVisitDate: string;
};

export type TAnalyticsDateFilter = {
  from?: string;
  to?: string;
};

@Injectable()
export class AnalyticsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findMembershipByUserId(
    userId: string,
  ): Promise<TAnalyticsMembershipContext | null> {
    return this.prismaService.salonMembership.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: MEMBERSHIP_CONTEXT_SELECT,
    });
  }

  async findMasters(salonId: string): Promise<TAnalyticsMasterRow[]> {
    return this.prismaService.salonMembership.findMany({
      where: {
        salonId,
        role: SalonRole.MASTER,
      },
      select: MASTER_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async findMasterContext(
    salonId: string,
    masterId: string,
  ): Promise<TAnalyticsMasterRow | null> {
    return this.prismaService.salonMembership.findFirst({
      where: {
        id: masterId,
        salonId,
        role: SalonRole.MASTER,
      },
      select: MASTER_SELECT,
    });
  }

  async countServices(salonId: string): Promise<number> {
    return this.prismaService.service.count({
      where: { salonId },
    });
  }

  async findBookings(
    salonId: string,
    filters: { masterId?: string; from?: string; to?: string } = {},
  ): Promise<TAnalyticsBookingRow[]> {
    return this.prismaService.booking.findMany({
      where: {
        salonId,
        ...(filters.masterId ? { masterId: filters.masterId } : {}),
        ...(filters.from || filters.to
          ? {
              date: {
                ...(filters.from ? { gte: filters.from } : {}),
                ...(filters.to ? { lte: filters.to } : {}),
              },
            }
          : {}),
      },
      select: ANALYTICS_BOOKING_SELECT,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async findBookingWindows(
    salonId: string,
    filters: { masterId?: string; from?: string; to?: string } = {},
  ): Promise<TAnalyticsWindowRow[]> {
    return this.prismaService.bookingWindow.findMany({
      where: {
        salonId,
        ...(filters.masterId ? { masterId: filters.masterId } : {}),
        ...(filters.from || filters.to
          ? {
              date: {
                ...(filters.from ? { gte: filters.from } : {}),
                ...(filters.to ? { lte: filters.to } : {}),
              },
            }
          : {}),
      },
      select: ANALYTICS_WINDOW_SELECT,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async findClientFirstVisits(
    salonId: string,
    masterId?: string,
  ): Promise<TAnalyticsFirstVisitRow[]> {
    const rows = await this.prismaService.booking.groupBy({
      by: ['clientPhone'],
      where: {
        salonId,
        ...(masterId ? { masterId } : {}),
        status: {
          notIn: [BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
        },
      },
      _min: {
        date: true,
      },
    });

    return rows.flatMap(row =>
      row._min.date
        ? [{ clientPhone: row.clientPhone, firstVisitDate: row._min.date }]
        : [],
    );
  }
}
