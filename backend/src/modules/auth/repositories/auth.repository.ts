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
        password: true,
        createdAt: true,
      },
    });
  }

  async registerUser(relationUser: TUserForRelation): Promise<TUserPublic> {
    try {
      // Занятость email проверяет уникальный индекс в PostgreSQL, а не
      // предварительный SELECT: между проверкой и вставкой два параллельных
      // запроса успевали пройти проверку оба, и второй падал с 500 (P2002).
      return await this.prismaService.user.create({
        data: {
          email: relationUser.email,
          password: relationUser.hashPassword,
        },
        select: {
          id: true,
          email: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException(
          'Пользователь с таким email уже существует!',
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

  private isUniqueViolation(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
