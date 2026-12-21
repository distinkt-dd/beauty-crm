import { Injectable } from '@nestjs/common';
import { writeAudit } from '../../../common/audit.js';
import type {
  TSalon,
  TSalonInvitation,
  TSalonJoinRequest,
  TSalonMaster,
} from '../../../common/types/salon.js';
import {
  InvitationStatus,
  JoinRequestStatus,
  Prisma,
  SalonRole,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

const SALON_SELECT = {
  id: true,
  name: true,
  slug: true,
  createdAt: true,
  updatedAt: true,
} as const;

const JOIN_REQUEST_SELECT = {
  id: true,
  userId: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
    },
  },
} as const satisfies Prisma.SalonJoinRequestSelect;

const INVITATION_SELECT = {
  id: true,
  email: true,
  token: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.SalonInvitationSelect;

const MASTER_SELECT = {
  id: true,
  salonId: true,
  userId: true,
  role: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
    },
  },
} as const satisfies Prisma.SalonMembershipSelect;

@Injectable()
export class SalonsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findCurrentSalon(userId: string): Promise<TSalon | null> {
    const membership = await this.prismaService.salonMembership.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
        role: true,
        salon: { select: SALON_SELECT },
      },
    });

    if (!membership) {
      return null;
    }

    return {
      ...membership.salon,
      role: membership.role,
    };
  }

  async updateSalonName(
    salonId: string,
    name: string,
  ): Promise<Omit<TSalon, 'role'>> {
    return this.prismaService.salon.update({
      where: { id: salonId },
      data: { name },
      select: SALON_SELECT,
    });
  }

  async findJoinRequests(salonId: string): Promise<TSalonJoinRequest[]> {
    return this.prismaService.salonJoinRequest.findMany({
      where: {
        salonId,
        status: JoinRequestStatus.PENDING,
      },
      select: JOIN_REQUEST_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async findJoinRequest(
    salonId: string,
    requestId: string,
  ): Promise<TSalonJoinRequest | null> {
    return this.prismaService.salonJoinRequest.findFirst({
      where: { id: requestId, salonId },
      select: JOIN_REQUEST_SELECT,
    });
  }

  async approveJoinRequest(
    salonId: string,
    requestId: string,
    userId: string,
    actorUserId: string,
  ): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const updated = await tx.salonJoinRequest.updateMany({
        where: {
          id: requestId,
          salonId,
          status: JoinRequestStatus.PENDING,
        },
        data: { status: JoinRequestStatus.APPROVED },
      });
      if (updated.count !== 1) {
        return false;
      }

      const master = await tx.salonMembership.create({
        data: {
          salonId,
          userId,
          role: SalonRole.MASTER,
        },
        select: { id: true },
      });
      await writeAudit(tx, salonId, actorUserId, 'MASTER_ADDED', master.id);
      return true;
    });
  }

  async rejectJoinRequest(
    salonId: string,
    requestId: string,
  ): Promise<boolean> {
    const updated = await this.prismaService.salonJoinRequest.updateMany({
      where: {
        id: requestId,
        salonId,
        status: JoinRequestStatus.PENDING,
      },
      data: { status: JoinRequestStatus.REJECTED },
    });

    return updated.count === 1;
  }

  async findMembershipByUserId(
    userId: string,
  ): Promise<{ id: string; salonId: string } | null> {
    return this.prismaService.salonMembership.findFirst({
      where: { userId },
      select: { id: true, salonId: true },
    });
  }

  async findUserByEmail(email: string): Promise<{
    id: string;
    email: string;
    role: SalonRole | null;
    memberships: Array<{ salonId: string }>;
  } | null> {
    return this.prismaService.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        role: true,
        memberships: {
          select: { salonId: true },
          take: 1,
        },
      },
    });
  }

  async findPendingInvitation(
    salonId: string,
    email: string,
  ): Promise<{ id: string } | null> {
    return this.prismaService.salonInvitation.findFirst({
      where: {
        salonId,
        email,
        status: InvitationStatus.PENDING,
      },
      select: { id: true },
    });
  }

  async findInvitations(salonId: string): Promise<TSalonInvitation[]> {
    return this.prismaService.salonInvitation.findMany({
      where: {
        salonId,
        status: InvitationStatus.PENDING,
      },
      select: INVITATION_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async createInvitation(data: {
    salonId: string;
    email: string;
    token: string;
  }, actorUserId: string): Promise<TSalonInvitation> {
    return this.prismaService.$transaction(async (tx) => {
      const invitation = await tx.salonInvitation.create({
        data: { ...data, status: InvitationStatus.PENDING },
        select: INVITATION_SELECT,
      });
      await writeAudit(tx, data.salonId, actorUserId, 'MASTER_INVITED', invitation.id);
      return invitation;
    });
  }

  async findInvitation(
    salonId: string,
    invitationId: string,
  ): Promise<{ id: string } | null> {
    return this.prismaService.salonInvitation.findFirst({
      where: {
        id: invitationId,
        salonId,
        status: InvitationStatus.PENDING,
      },
      select: { id: true },
    });
  }

  async deleteInvitation(
    salonId: string,
    invitationId: string,
    actorUserId: string,
  ): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const deleted = await tx.salonInvitation.deleteMany({
        where: { id: invitationId, salonId, status: InvitationStatus.PENDING },
      });
      if (deleted.count !== 1) return false;
      await writeAudit(tx, salonId, actorUserId, 'MASTER_INVITATION_REVOKED', invitationId);
      return true;
    });
  }

  async findMasters(salonId: string): Promise<TSalonMaster[]> {
    return this.prismaService.salonMembership.findMany({
      where: {
        salonId,
        role: SalonRole.MASTER,
      },
      select: MASTER_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async findMaster(
    salonId: string,
    masterId: string,
  ): Promise<TSalonMaster | null> {
    return this.prismaService.salonMembership.findFirst({
      where: {
        id: masterId,
        salonId,
        role: SalonRole.MASTER,
      },
      select: MASTER_SELECT,
    });
  }

  async findUserByPhone(
    phone: string,
    excludeUserId: string,
  ): Promise<{ id: string } | null> {
    return this.prismaService.user.findFirst({
      where: {
        phone,
        id: { not: excludeUserId },
      },
      select: { id: true },
    });
  }

  async updateMasterUser(
    userId: string,
    data: { name?: string; phone?: string },
    context: { salonId: string; masterId: string; actorUserId: string },
  ): Promise<void> {
    const { salonId, masterId, actorUserId } = context;
    await this.prismaService.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId, memberships: { some: { id: masterId, salonId, role: SalonRole.MASTER } } },
        data,
        select: { id: true },
      });
      await writeAudit(tx, salonId, actorUserId, 'MASTER_UPDATED', masterId);
    });
  }

  async deleteMaster(
    salonId: string,
    masterId: string,
    actorUserId: string,
  ): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const deleted = await tx.salonMembership.deleteMany({
        where: { id: masterId, salonId, role: SalonRole.MASTER },
      });
      if (deleted.count !== 1) return false;
      await writeAudit(tx, salonId, actorUserId, 'MASTER_REMOVED', masterId);
      return true;
    });
  }
}
