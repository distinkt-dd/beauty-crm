import { Injectable } from '@nestjs/common';
import type {
  TBooking,
  TBookingWindow,
} from '../../../common/types/booking.js';
import type {
  TPublicBookingSlot,
  TPublicSalon,
} from '../../../common/types/public-booking.js';
import {
  BookingStatus,
  Prisma,
  SalonRole,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

const BOOKING_SELECT = {
  id: true,
  salonId: true,
  clientName: true,
  clientPhone: true,
  clientEmail: true,
  serviceId: true,
  serviceName: true,
  servicePrice: true,
  masterId: true,
  masterName: true,
  date: true,
  startTime: true,
  wishes: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.BookingSelect;

const WINDOW_SELECT = {
  id: true,
  salonId: true,
  masterId: true,
  date: true,
  startTime: true,
  endTime: true,
  createdAt: true,
  updatedAt: true,
  master: {
    select: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  },
} as const satisfies Prisma.BookingWindowSelect;

const MEMBERSHIP_CONTEXT_SELECT = {
  id: true,
  salonId: true,
  role: true,
  minBookingWindowsPerMonth: true,
  maxBookingWindowsPerMonth: true,
  user: {
    select: {
      name: true,
      email: true,
    },
  },
  salon: {
    select: {
      minBookingWindowsPerMonth: true,
      maxBookingWindowsPerMonth: true,
      bookingStepMinutes: true,
    },
  },
} as const satisfies Prisma.SalonMembershipSelect;

const PUBLIC_SALON_SELECT = {
  id: true,
  name: true,
  slug: true,
  bookingStepMinutes: true,
  services: {
    select: {
      id: true,
      salonId: true,
      name: true,
      description: true,
      price: true,
      photos: {
        select: {
          id: true,
          url: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'asc' },
      },
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'asc' },
  },
  memberships: {
    where: { role: SalonRole.MASTER },
    select: {
      id: true,
      user: {
        select: {
          name: true,
          email: true,
          showcasePhotos: {
            select: {
              id: true,
              url: true,
            },
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  },
} as const satisfies Prisma.SalonSelect;

const PUBLIC_SLOT_SELECT = {
  id: true,
  masterId: true,
  date: true,
  startTime: true,
  status: true,
} as const satisfies Prisma.BookingSelect;

type TWindowRow = Prisma.BookingWindowGetPayload<{
  select: typeof WINDOW_SELECT;
}>;

export type TBookingMembershipContext = Prisma.SalonMembershipGetPayload<{
  select: typeof MEMBERSHIP_CONTEXT_SELECT;
}>;

export type TBookingCreateData = {
  salonId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  masterId: string;
  masterName: string;
  date: string;
  startTime: string;
  wishes: string | null;
  status: BookingStatus;
  publicAccessTokenHash?: string;
  publicAccessExpiresAt?: Date;
};

export type TBookingUpdateData = {
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string | null;
  serviceId?: string;
  serviceName?: string;
  servicePrice?: number;
  masterId?: string;
  masterName?: string;
  date?: string;
  startTime?: string;
  wishes?: string | null;
  status?: BookingStatus;
};

function toBookingWindow(row: TWindowRow): TBookingWindow {
  const { master, ...window } = row;
  return {
    ...window,
    masterName: master.user.name ?? master.user.email,
  };
}

@Injectable()
export class BookingsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findMembershipContextByUserId(
    userId: string,
  ): Promise<TBookingMembershipContext | null> {
    return this.prismaService.salonMembership.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: MEMBERSHIP_CONTEXT_SELECT,
    });
  }

  async findMasterContext(
    salonId: string,
    masterId: string,
  ): Promise<TBookingMembershipContext | null> {
    return this.prismaService.salonMembership.findFirst({
      where: {
        id: masterId,
        salonId,
        role: SalonRole.MASTER,
      },
      select: MEMBERSHIP_CONTEXT_SELECT,
    });
  }

  async findMastersContext(
    salonId: string,
  ): Promise<TBookingMembershipContext[]> {
    return this.prismaService.salonMembership.findMany({
      where: {
        salonId,
        role: SalonRole.MASTER,
      },
      select: MEMBERSHIP_CONTEXT_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async findSalonBySlug(
    slug: string,
  ): Promise<{ id: string; bookingStepMinutes: number } | null> {
    return this.prismaService.salon.findUnique({
      where: { slug },
      select: { id: true, bookingStepMinutes: true },
    });
  }

  async findPublicSalonBySlug(slug: string): Promise<TPublicSalon | null> {
    const salon = await this.prismaService.salon.findUnique({
      where: { slug },
      select: PUBLIC_SALON_SELECT,
    });
    if (!salon) {
      return null;
    }

    return {
      id: salon.id,
      name: salon.name,
      slug: salon.slug,
      bookingStepMinutes: salon.bookingStepMinutes,
      services: salon.services,
      masters: salon.memberships.map((membership) => ({
        id: membership.id,
        name: membership.user.name ?? 'Мастер',
        showcasePhotos: membership.user.showcasePhotos,
      })),
    };
  }

  async findPublicSchedule(
    salonId: string,
    masterId?: string,
  ): Promise<{
    windows: TBookingWindow[];
    bookings: TPublicBookingSlot[];
  }> {
    const [windows, bookings] = await Promise.all([
      this.prismaService.bookingWindow.findMany({
        where: {
          salonId,
          ...(masterId ? { masterId } : {}),
        },
        select: WINDOW_SELECT,
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      }),
      this.prismaService.booking.findMany({
        where: {
          salonId,
          ...(masterId ? { masterId } : {}),
          status: {
            notIn: [BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
          },
        },
        select: PUBLIC_SLOT_SELECT,
      }),
    ]);

    return {
      windows: windows.map((row) => ({ ...toBookingWindow(row), masterName: row.master.user.name ?? 'Мастер' })),
      bookings,
    };
  }

  async findBookingWithPublicAccess(slug: string, bookingId: string, tokenHash: string, now: Date): Promise<TBooking | null> {
    return this.prismaService.booking.findFirst({
      where: { id: bookingId, salon: { slug }, publicAccessTokenHash: tokenHash, publicAccessExpiresAt: { gt: now } },
      select: BOOKING_SELECT,
    });
  }

  async findBookings(
    salonId: string,
    masterId?: string,
  ): Promise<TBooking[]> {
    return this.prismaService.booking.findMany({
      where: {
        salonId,
        ...(masterId ? { masterId } : {}),
      },
      select: BOOKING_SELECT,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async findBooking(
    salonId: string,
    bookingId: string,
  ): Promise<TBooking | null> {
    return this.prismaService.booking.findFirst({
      where: { id: bookingId, salonId },
      select: BOOKING_SELECT,
    });
  }

  async findService(
    salonId: string,
    serviceId: string,
  ): Promise<{ id: string; name: string; price: number } | null> {
    return this.prismaService.service.findFirst({
      where: { id: serviceId, salonId },
      select: { id: true, name: true, price: true },
    });
  }

  async findMaster(
    salonId: string,
    masterId: string,
  ): Promise<{ id: string; name: string } | null> {
    const master = await this.prismaService.salonMembership.findFirst({
      where: {
        id: masterId,
        salonId,
        role: SalonRole.MASTER,
      },
      select: {
        id: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });
    if (!master) {
      return null;
    }

    return {
      id: master.id,
      name: master.user.name ?? master.user.email,
    };
  }

  async findBookingWindowForTime(
    masterId: string,
    date: string,
    startTime: string,
  ): Promise<{ id: string } | null> {
    return this.prismaService.bookingWindow.findFirst({
      where: {
        masterId,
        date,
        startTime: { lte: startTime },
        endTime: { gt: startTime },
      },
      select: { id: true },
    })
  }

  async findBookingConflict(
    salonId: string,
    masterId: string,
    date: string,
    startTime: string,
    excludeBookingId?: string,
  ): Promise<{ id: string } | null> {
    return this.prismaService.booking.findFirst({
      where: {
        salonId,
        masterId,
        date,
        startTime,
        status: {
          notIn: [BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
        },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
      select: { id: true },
    });
  }

  async createBooking(data: TBookingCreateData): Promise<TBooking> {
    return this.prismaService.booking.create({
      data,
      select: BOOKING_SELECT,
    });
  }

  async updateBooking(
    bookingId: string,
    data: TBookingUpdateData,
  ): Promise<TBooking> {
    return this.prismaService.booking.update({
      where: { id: bookingId },
      data,
      select: BOOKING_SELECT,
    });
  }

  async findBookingWindows(
    salonId: string,
    filters: { month?: string; masterId?: string },
  ): Promise<TBookingWindow[]> {
    const rows = await this.prismaService.bookingWindow.findMany({
      where: {
        salonId,
        ...(filters.masterId ? { masterId: filters.masterId } : {}),
        ...(filters.month ? { date: { startsWith: filters.month } } : {}),
      },
      select: WINDOW_SELECT,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });

    return rows.map(toBookingWindow);
  }

  async findBookingWindow(
    salonId: string,
    windowId: string,
  ): Promise<{ id: string; masterId: string; date: string } | null> {
    return this.prismaService.bookingWindow.findFirst({
      where: { id: windowId, salonId },
      select: { id: true, masterId: true, date: true },
    });
  }

  async findOverlappingBookingWindow(
    masterId: string,
    date: string,
    startTime: string,
    endTime: string,
  ): Promise<{ id: string } | null> {
    return this.prismaService.bookingWindow.findFirst({
      where: {
        masterId,
        date,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
      select: { id: true },
    });
  }

  async countBookingWindowsInMonth(
    masterId: string,
    month: string,
  ): Promise<number> {
    return this.prismaService.bookingWindow.count({
      where: {
        masterId,
        date: { startsWith: month },
      },
    });
  }

  async createBookingWindow(data: {
    salonId: string;
    masterId: string;
    date: string;
    startTime: string;
    endTime: string;
  }): Promise<TBookingWindow> {
    const row = await this.prismaService.bookingWindow.create({
      data,
      select: WINDOW_SELECT,
    });
    return toBookingWindow(row);
  }

  async deleteBookingWindow(
    salonId: string,
    windowId: string,
  ): Promise<boolean> {
    const deleted = await this.prismaService.bookingWindow.deleteMany({
      where: { id: windowId, salonId },
    });

    return deleted.count === 1;
  }

  async updateSalonWindowLimits(
    salonId: string,
    data: {
      minBookingWindowsPerMonth: number;
      maxBookingWindowsPerMonth: number;
      bookingStepMinutes?: number;
    },
  ): Promise<void> {
    await this.prismaService.salon.update({
      where: { id: salonId },
      data,
      select: { id: true },
    });
  }

  async updateMasterWindowLimits(
    masterId: string,
    data: {
      minBookingWindowsPerMonth: number | null;
      maxBookingWindowsPerMonth: number | null;
    },
  ): Promise<void> {
    await this.prismaService.salonMembership.update({
      where: { id: masterId },
      data,
      select: { id: true },
    });
  }
}
