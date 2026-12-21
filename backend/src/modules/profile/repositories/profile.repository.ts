import { Injectable } from '@nestjs/common';
import { writeAudit } from '../../../common/audit.js';
import type {
  TProfileInvitation,
  TProfileJoinRequest,
  TUserProfile,
} from '../../../common/types/profile.js';
import {
  InvitationStatus,
  JoinRequestStatus,
  Prisma,
  SalonRole,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

export type TSetupOwnerProfile = {
  userId: string;
  name: string;
  salonName: string;
  slug: string;
};

const PROFILE_SELECT = {
  id: true,
  email: true,
  phone: true,
  name: true,
  role: true,
  avatarUrl: true,
  createdAt: true,
  memberships: {
    select: {
      role: true,
      salon: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
    take: 1,
  },
  showcasePhotos: {
    select: {
      id: true,
      url: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  },
} as const satisfies Prisma.UserSelect;

const JOIN_REQUEST_SELECT = {
  id: true,
  salonId: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  salon: { select: { name: true } },
} as const satisfies Prisma.SalonJoinRequestSelect;

const INVITATION_SELECT = {
  id: true,
  salonId: true,
  email: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  salon: { select: { name: true } },
} as const satisfies Prisma.SalonInvitationSelect;

type TProfileRow = Prisma.UserGetPayload<{ select: typeof PROFILE_SELECT }>;
type TJoinRequestRow = Prisma.SalonJoinRequestGetPayload<{
  select: typeof JOIN_REQUEST_SELECT;
}>;
type TInvitationRow = Prisma.SalonInvitationGetPayload<{
  select: typeof INVITATION_SELECT;
}>;

@Injectable()
export class ProfileRepository {
  constructor(private readonly prismaService: PrismaService) {}

  private toJoinRequest(
    request: TJoinRequestRow | null,
  ): TProfileJoinRequest | null {
    if (!request) {
      return null;
    }

    return {
      id: request.id,
      salonId: request.salonId,
      salonName: request.salon.name,
      status: request.status,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    };
  }

  private toInvitation(invitation: TInvitationRow): TProfileInvitation {
    return {
      id: invitation.id,
      salonId: invitation.salonId,
      salonName: invitation.salon.name,
      email: invitation.email,
      status: invitation.status,
      createdAt: invitation.createdAt,
      updatedAt: invitation.updatedAt,
    };
  }

  private toProfile(
    user: TProfileRow,
    joinRequest: TJoinRequestRow | null,
    invitations: TInvitationRow[],
  ): TUserProfile {
    const membership = user.memberships[0];
    const salon = membership
      ? {
          id: membership.salon.id,
          name: membership.salon.name,
          slug: membership.salon.slug,
          role: membership.role,
        }
      : null;

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      name: user.name,
      role: user.role,
      avatarUrl: user.avatarUrl,
      isProfileCompleted: Boolean(user.name && user.role),
      salon,
      joinRequest: this.toJoinRequest(joinRequest),
      invitations: invitations.map((invitation) =>
        this.toInvitation(invitation),
      ),
      showcasePhotos: user.showcasePhotos.map((photo) => ({
        id: photo.id,
        url: photo.url,
        createdAt: photo.createdAt,
      })),
      createdAt: user.createdAt,
    };
  }

  async findProfileByUserId(userId: string): Promise<TUserProfile | null> {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: PROFILE_SELECT,
    });
    if (!user) {
      return null;
    }

    const [joinRequest, invitations] = await Promise.all([
      this.prismaService.salonJoinRequest.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: JOIN_REQUEST_SELECT,
      }),
      this.prismaService.salonInvitation.findMany({
        where: {
          email: user.email,
          status: InvitationStatus.PENDING,
        },
        orderBy: { createdAt: 'desc' },
        select: INVITATION_SELECT,
      }),
    ]);

    return this.toProfile(user, joinRequest, invitations);
  }

  async setupOwnerProfile(data: TSetupOwnerProfile): Promise<void> {
    await this.prismaService.$transaction(async (tx) => {
      const membership = await tx.salonMembership.findFirst({
        where: { userId: data.userId },
        orderBy: { createdAt: 'asc' },
        select: { id: true, salonId: true },
      });

      await tx.user.update({
        where: { id: data.userId },
        data: {
          name: data.name,
          role: SalonRole.OWNER,
        },
      });

      if (membership) {
        await tx.salonMembership.update({
          where: { id: membership.id },
          data: { role: SalonRole.OWNER },
        });
        await tx.salon.update({
          where: { id: membership.salonId },
          data: { name: data.salonName },
        });
        return;
      }

      await tx.salon.create({
        data: {
          name: data.salonName,
          slug: data.slug,
          memberships: {
            create: {
              userId: data.userId,
              role: SalonRole.OWNER,
            },
          },
        },
      });
    });
  }

  async setupMasterProfile(userId: string, name: string): Promise<void> {
    await this.prismaService.user.update({
      where: { id: userId },
      data: {
        name,
        role: SalonRole.MASTER,
      },
    });
  }

  async findSalonForJoin(
    value: string,
  ): Promise<{ id: string; name: string } | null> {
    return this.prismaService.salon.findFirst({
      where: {
        OR: [{ id: value }, { slug: value }],
      },
      select: { id: true, name: true },
    });
  }

  async findPendingJoinRequest(userId: string): Promise<{ id: string } | null> {
    return this.prismaService.salonJoinRequest.findFirst({
      where: {
        userId,
        status: JoinRequestStatus.PENDING,
      },
      select: { id: true },
    });
  }

  async createJoinRequest(userId: string, salonId: string): Promise<void> {
    await this.prismaService.salonJoinRequest.create({
      data: {
        userId,
        salonId,
        status: JoinRequestStatus.PENDING,
      },
    });
  }

  async cancelPendingJoinRequests(userId: string): Promise<void> {
    await this.prismaService.salonJoinRequest.updateMany({
      where: {
        userId,
        status: JoinRequestStatus.PENDING,
      },
      data: { status: JoinRequestStatus.CANCELLED },
    });
  }

  async findReceivedInvitation(
    invitationId: string,
    email: string,
  ): Promise<{
    id: string;
    salonId: string;
    status: InvitationStatus;
  } | null> {
    return this.prismaService.salonInvitation.findFirst({
      where: { id: invitationId, email },
      select: { id: true, salonId: true, status: true },
    });
  }

  async findInvitationByToken(token: string): Promise<{
    id: string;
    salonId: string;
    salonName: string;
    email: string;
    status: InvitationStatus;
  } | null> {
    const invitation = await this.prismaService.salonInvitation.findUnique({
      where: { token },
      select: {
        id: true,
        salonId: true,
        email: true,
        status: true,
        salon: { select: { name: true } },
      },
    });
    if (!invitation) {
      return null;
    }

    return {
      id: invitation.id,
      salonId: invitation.salonId,
      salonName: invitation.salon.name,
      email: invitation.email,
      status: invitation.status,
    };
  }

  async acceptInvitationByToken(params: {
    invitationId: string;
    token: string;
    email: string;
    salonId: string;
    userId: string;
    name: string;
  }): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const updated = await tx.salonInvitation.updateMany({
        where: {
          id: params.invitationId,
          token: params.token,
          email: params.email,
          status: InvitationStatus.PENDING,
        },
        data: { status: InvitationStatus.ACCEPTED },
      });
      if (updated.count !== 1) {
        return false;
      }

      await tx.user.update({
        where: { id: params.userId },
        data: {
          name: params.name,
          role: SalonRole.MASTER,
        },
        select: { id: true },
      });
      const master = await tx.salonMembership.create({
        data: {
          salonId: params.salonId,
          userId: params.userId,
          role: SalonRole.MASTER,
        },
        select: { id: true },
      });
      await writeAudit(tx, params.salonId, params.userId, 'MASTER_ADDED', master.id);
      await tx.salonJoinRequest.updateMany({
        where: {
          userId: params.userId,
          status: JoinRequestStatus.PENDING,
        },
        data: { status: JoinRequestStatus.CANCELLED },
      });

      return true;
    });
  }

  async declineInvitationByToken(
    token: string,
    email: string,
  ): Promise<boolean> {
    const updated = await this.prismaService.salonInvitation.updateMany({
      where: {
        token,
        email,
        status: InvitationStatus.PENDING,
      },
      data: { status: InvitationStatus.DECLINED },
    });

    return updated.count === 1;
  }

  async acceptInvitation(
    invitationId: string,
    email: string,
    userId: string,
    salonId: string,
  ): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const updated = await tx.salonInvitation.updateMany({
        where: {
          id: invitationId,
          email,
          status: InvitationStatus.PENDING,
        },
        data: { status: InvitationStatus.ACCEPTED },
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
      await writeAudit(tx, salonId, userId, 'MASTER_ADDED', master.id);
      await tx.salonJoinRequest.updateMany({
        where: {
          userId,
          status: JoinRequestStatus.PENDING,
        },
        data: { status: JoinRequestStatus.CANCELLED },
      });

      return true;
    });
  }

  async declineInvitation(invitationId: string, email: string): Promise<boolean> {
    const updated = await this.prismaService.salonInvitation.updateMany({
      where: {
        id: invitationId,
        email,
        status: InvitationStatus.PENDING,
      },
      data: { status: InvitationStatus.DECLINED },
    });

    return updated.count === 1;
  }

  async updateUserName(
    userId: string,
    name: string,
  ): Promise<TUserProfile | null> {
    await this.prismaService.user.update({
      where: { id: userId },
      data: { name },
      select: { id: true },
    });

    return this.findProfileByUserId(userId);
  }

  async updateAvatar(
    userId: string,
    avatarUrl: string | null,
  ): Promise<TUserProfile | null> {
    await this.prismaService.user.update({
      where: { id: userId },
      data: { avatarUrl },
      select: { id: true },
    });

    return this.findProfileByUserId(userId);
  }

  async countShowcasePhotos(userId: string): Promise<number> {
    return this.prismaService.showcasePhoto.count({
      where: { userId },
    });
  }

  async createShowcasePhoto(userId: string, url: string): Promise<void> {
    await this.prismaService.showcasePhoto.create({
      data: { userId, url },
      select: { id: true },
    });
  }

  async findShowcasePhoto(
    userId: string,
    photoId: string,
  ): Promise<{ id: string; url: string } | null> {
    return this.prismaService.showcasePhoto.findFirst({
      where: { id: photoId, userId },
      select: { id: true, url: true },
    });
  }

  async deleteShowcasePhoto(
    userId: string,
    photoId: string,
  ): Promise<boolean> {
    const deleted = await this.prismaService.showcasePhoto.deleteMany({
      where: { id: photoId, userId },
    });

    return deleted.count === 1;
  }
}
