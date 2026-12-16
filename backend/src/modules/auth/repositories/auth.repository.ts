import { ConflictException, Injectable } from '@nestjs/common';
import {
  TUserForRelation,
  TUserPrivate,
  TUserPublic,
} from '../../../common/types/user.js';
import { Prisma } from '../../../generated/prisma/client.js';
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
    try {
      // Занятость email и телефона проверяет уникальный индекс в PostgreSQL, а не
      // предварительный SELECT: между проверкой и вставкой два параллельных
      // запроса успевали пройти проверку оба, и второй падал с 500 (P2002).
      return await this.prismaService.user.create({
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
    } catch (error) {
      const uniqueTarget = this.getUniqueViolationTarget(error);
      if (uniqueTarget !== null) {
        throw new ConflictException(
          uniqueTarget.includes('phone')
            ? 'Пользователь с таким телефоном уже существует!'
            : 'Пользователь с таким email уже существует!',
        );
      }

      throw error;
    }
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

  private getUniqueViolationTarget(error: unknown): string | null {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== 'P2002'
    ) {
      return null;
    }

    const target = error.meta?.target;
    if (Array.isArray(target)) {
      return target.map(String).join(',');
    }
    return typeof target === 'string' ? target : '';
  }
}
