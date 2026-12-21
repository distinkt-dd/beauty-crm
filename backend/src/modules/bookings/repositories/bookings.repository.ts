import { assertCanCreateBooking, billingEnabled, BOOKINGS_MODULE, subscriptionActive } from '../../billing/billing-policy.js';
import { ConflictException, Injectable } from '@nestjs/common';
import { writeAudit } from '../../../common/audit.js';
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
import { minutesToTime, timeToMinutes } from '../booking-time.js';

const BOOKING_SELECT = {
  id: true,
  salonId: true,
  clientName: true,
  clientPhone: true,
  clientEmail: true,
  serviceId: true,
  serviceName: true,
  servicePrice: true,
  serviceDurationMinutes: true,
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
      timezone: true,
    },
  },
} as const satisfies Prisma.SalonMembershipSelect;

const PUBLIC_SALON_SELECT = {
  id: true,
  name: true,
  slug: true,
  bookingStepMinutes: true,
  timezone: true,
  services: {
    select: {
      id: true,
      salonId: true,
      name: true,
      description: true,
      price: true,
      durationMinutes: true,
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
  serviceDurationMinutes: true,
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
  serviceDurationMinutes: number;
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
  serviceDurationMinutes?: number;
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
  ): Promise<{ id: string; bookingStepMinutes: number; timezone: string } | null> {
    return this.prismaService.salon.findUnique({
      where: { slug },
      select: { id: true, bookingStepMinutes: true, timezone: true },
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
      timezone: salon.timezone,
      canCreateBookings: !billingEnabled() || subscriptionActive((await this.prismaService.moduleSubscription.findUnique({
        where: { salonId_moduleCode: { salonId: salon.id, moduleCode: BOOKINGS_MODULE } },
        select: { activeUntil: true },
      }))?.activeUntil),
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
  ): Promise<{ id: string; name: string; price: number; durationMinutes: number } | null> {
    return this.prismaService.service.findFirst({
      where: { id: serviceId, salonId },
      select: { id: true, name: true, price: true, durationMinutes: true },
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
    endTime: string,
  ): Promise<{ id: string } | null> {
    return this.prismaService.bookingWindow.findFirst({
      where: {
        masterId,
        date,
        startTime: { lte: startTime },
        endTime: { gte: endTime },
      },
      select: { id: true },
    });
  }

  async findBookingConflict(
    salonId: string,
    masterId: string,
    date: string,
    startTime: string,
    durationMinutes: number,
    excludeBookingId?: string,
  ): Promise<{ id: string } | null> {
    const startMinute = timeToMinutes(startTime);
    const endTime = minutesToTime(startMinute + durationMinutes);
    const candidateBookings = await this.prismaService.booking.findMany({
      where: {
        salonId,
        masterId,
        date,
        startTime: { lt: endTime },
        status: {
          notIn: [BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
        },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
      select: { id: true, startTime: true, serviceDurationMinutes: true },
    });
    return candidateBookings.find(booking =>
      timeToMinutes(booking.startTime) + booking.serviceDurationMinutes > startMinute,
    ) ?? null;
  }

  async createBooking(
    data: TBookingCreateData,
    actorUserId: string | null,
  ): Promise<TBooking> {
    return this.prismaService.$transaction(async (tx) => {
      await assertCanCreateBooking(tx, data.salonId);
      const booking = await tx.booking.create({ data, select: BOOKING_SELECT });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: booking.id,
          toStatus: booking.status,
          changedByUserId: actorUserId,
          reason: actorUserId ? 'STAFF_CREATION' : 'PUBLIC_CREATION',
        },
      });
      await writeAudit(tx, booking.salonId, actorUserId, 'BOOKING_CREATED', booking.id);
      return booking;
    });
  }

  async updateBooking(
    bookingId: string,
    data: TBookingUpdateData,
    before: TBooking,
    actorUserId: string | null,
  ): Promise<TBooking> {
    return this.prismaService.$transaction(async (tx) => {
      const changed = await tx.booking.updateMany({
        where: {
          id: bookingId,
          salonId: before.salonId,
          status: before.status,
          updatedAt: before.updatedAt,
          masterId: before.masterId,
          date: before.date,
          startTime: before.startTime,
          serviceId: before.serviceId,
          serviceDurationMinutes: before.serviceDurationMinutes,
        },
        data,
      });
      if (changed.count !== 1) {
        throw new ConflictException('Запись уже изменилась. Обновите страницу и повторите действие.');
      }
      const booking = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        select: BOOKING_SELECT,
      });
      if (booking.status !== before.status) {
        await tx.bookingStatusHistory.create({
          data: {
            bookingId,
            fromStatus: before.status,
            toStatus: booking.status,
            changedByUserId: actorUserId,
            reason: actorUserId ? 'STAFF_STATUS_CHANGE' : 'PUBLIC_CANCELLATION',
          },
        });
        await writeAudit(tx, booking.salonId, actorUserId, 'BOOKING_STATUS_CHANGED', bookingId);
        if (booking.status === BookingStatus.CANCELLED) {
          await writeAudit(tx, booking.salonId, actorUserId, 'BOOKING_CANCELLED', bookingId);
        }
      }
      if (booking.date !== before.date || booking.startTime !== before.startTime ||
          booking.masterId !== before.masterId || booking.serviceDurationMinutes !== before.serviceDurationMinutes) {
        await writeAudit(tx, booking.salonId, actorUserId, 'BOOKING_RESCHEDULED', bookingId);
      }
      return booking;
    });
  }

  async findBookingStatusHistory(salonId: string, bookingId: string) {
    return this.prismaService.bookingStatusHistory.findMany({
      where: { bookingId, booking: { salonId } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  async findAuditLog(salonId: string) {
    return this.prismaService.auditLog.findMany({
      where: { salonId },
      select: { id: true, actorUserId: true, action: true, targetId: true, createdAt: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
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
  }, actorUserId: string): Promise<TBookingWindow> {
    return this.prismaService.$transaction(async (tx) => {
      const row = await tx.bookingWindow.create({ data, select: WINDOW_SELECT });
      await writeAudit(tx, data.salonId, actorUserId, 'BOOKING_WINDOW_CREATED', row.id);
      return toBookingWindow(row);
    });
  }

  async deleteBookingWindow(
    salonId: string,
    windowId: string,
    actorUserId: string,
  ): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const deleted = await tx.bookingWindow.deleteMany({ where: { id: windowId, salonId } });
      if (deleted.count !== 1) return false;
      await writeAudit(tx, salonId, actorUserId, 'BOOKING_WINDOW_DELETED', windowId);
      return true;
    });
  }

  async updateSalonWindowLimits(
    salonId: string,
    data: {
      minBookingWindowsPerMonth: number;
      maxBookingWindowsPerMonth: number;
      bookingStepMinutes?: number;
      timezone?: string;
    },
    actorUserId: string,
  ): Promise<void> {
    await this.prismaService.$transaction(async (tx) => {
      await tx.salon.update({ where: { id: salonId }, data, select: { id: true } });
      await writeAudit(tx, salonId, actorUserId, 'SALON_WINDOW_LIMITS_UPDATED', salonId);
    });
  }

  async updateMasterWindowLimits(
    masterId: string,
    data: {
      minBookingWindowsPerMonth: number | null;
      maxBookingWindowsPerMonth: number | null;
    },
    salonId: string,
    actorUserId: string,
  ): Promise<void> {
    await this.prismaService.$transaction(async (tx) => {
      await tx.salonMembership.update({
        where: { id: masterId, salonId, role: SalonRole.MASTER },
        data,
        select: { id: true },
      });
      await writeAudit(tx, salonId, actorUserId, 'MASTER_WINDOW_LIMITS_UPDATED', masterId);
    });
  }
}
