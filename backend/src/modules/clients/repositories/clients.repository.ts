import { Injectable } from '@nestjs/common';
import { writeAudit } from '../../../common/audit.js';
import {
  BookingStatus,
  Prisma,
  type SalonRole,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

const CLIENT_BOOKING_SELECT = {
  id: true,
  clientName: true,
  clientPhone: true,
  clientEmail: true,
  serviceName: true,
  servicePrice: true,
  masterId: true,
  masterName: true,
  date: true,
  startTime: true,
  wishes: true,
  status: true,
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

  async findClientBookings(
    salonId: string,
    clientPhone: string,
    masterId?: string,
  ): Promise<TClientBookingRow[]> {
    return this.prismaService.booking.findMany({
      where: {
        salonId,
        clientPhone,
        ...(masterId ? { masterId } : {}),
      },
      select: CLIENT_BOOKING_SELECT,
      orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
    });
  }

  async findNotes(salonId: string): Promise<
    Array<{
      clientPhone: string;
      notes: string | null;
    }>
  > {
    return this.prismaService.clientNote.findMany({
      where: { salonId },
      select: {
        clientPhone: true,
        notes: true,
      },
    });
  }

  async findClientNote(
    salonId: string,
    clientPhone: string,
  ): Promise<{ id: string; notes: string | null } | null> {
    return this.prismaService.clientNote.findUnique({
      where: {
        salonId_clientPhone: {
          salonId,
          clientPhone,
        },
      },
      select: { id: true, notes: true },
    });
  }

  async recordNoteRead(salonId: string, userId: string, noteId?: string): Promise<void> {
    await writeAudit(this.prismaService, salonId, userId, 'CLIENT_NOTES_READ', noteId);
  }

  async upsertClientNote(
    salonId: string,
    clientPhone: string,
    notes: string | null,
    userId: string,
  ): Promise<void> {
    await this.prismaService.$transaction(async (tx) => {
      const note = await tx.clientNote.upsert({
        where: { salonId_clientPhone: { salonId, clientPhone } },
        create: { salonId, clientPhone, notes },
        update: { notes },
        select: { id: true },
      });
      await writeAudit(tx, salonId, userId, 'CLIENT_NOTES_UPDATED', note.id);
    });
  }
}
