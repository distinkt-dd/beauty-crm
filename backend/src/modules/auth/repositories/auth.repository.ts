import { Injectable } from '@nestjs/common';
import {
  TUserForRelation,
  TUserPrivate,
  TUserPublic,
} from '../../../common/types/user.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

export type TCreateRefreshToken = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};

export type TRotateRefreshToken = {
  oldId: string;
  oldTokenHash: string;
  userId: string;
  now: Date;
  next: TCreateRefreshToken;
};

@Injectable()
export class AuthRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findPublicUserById(id: string): Promise<TUserPublic | null> {
    return this.prismaService.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    });
  }

  async getExistingUser(email: string): Promise<TUserPrivate | null> {
    return this.prismaService.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        phone: true,
        password: true,
        createdAt: true,
      },
    });
  }

  async registerUser(relationUser: TUserForRelation): Promise<TUserPublic> {
    // Занятость email и телефона проверяет уникальный индекс в PostgreSQL:
    // ошибку P2002 централизованно преобразует глобальный AllExceptionsFilter.
    return this.prismaService.user.create({
      data: {
        email: relationUser.email,
        phone: relationUser.phone,
        password: relationUser.hashPassword,
      },
      select: {
        id: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    });
  }

  async createRefreshToken(data: TCreateRefreshToken): Promise<void> {
    await this.prismaService.refreshToken.create({ data });
  }

  async rotateRefreshToken(params: TRotateRefreshToken): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: {
          id: params.oldId,
          userId: params.userId,
          tokenHash: params.oldTokenHash,
          revokedAt: null,
          expiresAt: { gt: params.now },
        },
        data: { revokedAt: params.now },
      });

      if (revoked.count !== 1) {
        return false;
      }

      await tx.refreshToken.create({ data: params.next });
      return true;
    });
  }

  async revokeRefreshTokenByHash(tokenHash: string): Promise<void> {
    await this.prismaService.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
