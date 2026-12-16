import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { AuthRepository } from './auth.repository.js';

const RELATION_USER = {
  email: 'dmitry@example.com',
  phone: '+79991234567',
  hashPassword: '$argon2id$v=19$m=65536,t=3,p=4$fake-salt$fake-hash',
};

const CREATED_ROW = {
  id: '2f1c6a52-6f9f-4a4e-9b1f-9d1c1e0b8a11',
  email: RELATION_USER.email,
  phone: RELATION_USER.phone,
  createdAt: new Date('2026-11-18T10:00:00.000Z'),
};

describe('AuthRepository', () => {
  let repository: AuthRepository;

  const tx = {
    refreshToken: {
      updateMany: vi.fn(),
      create: vi.fn(),
    },
  };

  const prismaService = {
    user: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },
    refreshToken: {
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prismaService.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => Promise<unknown>) =>
        callback(tx),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthRepository,
        { provide: PrismaService, useValue: prismaService },
      ],
    }).compile();

    repository = module.get<AuthRepository>(AuthRepository);
  });

  it('создаёт пользователя и возвращает только публичные поля', async () => {
    prismaService.user.create.mockResolvedValue(CREATED_ROW);

    await expect(repository.registerUser(RELATION_USER)).resolves.toEqual(
      CREATED_ROW,
    );

    expect(prismaService.user.create).toHaveBeenCalledWith({
      data: {
        email: RELATION_USER.email,
        phone: RELATION_USER.phone,
        password: RELATION_USER.hashPassword,
      },
      select: { id: true, email: true, phone: true, createdAt: true },
    });
  });

  it('превращает нарушение уникальности email (P2002) в ConflictException', async () => {
    prismaService.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed on the fields: (`email`)',
        {
          code: 'P2002',
          clientVersion: 'test',
          meta: { target: ['email'] },
        },
      ),
    );

    await expect(repository.registerUser(RELATION_USER)).rejects.toMatchObject({
      status: 409,
      message: 'Пользователь с таким email уже существует!',
    });
  });

  it('превращает нарушение уникальности телефона (P2002) в ConflictException', async () => {
    prismaService.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed on the fields: (`phone`)',
        {
          code: 'P2002',
          clientVersion: 'test',
          meta: { target: ['phone'] },
        },
      ),
    );

    await expect(repository.registerUser(RELATION_USER)).rejects.toMatchObject({
      status: 409,
      message: 'Пользователь с таким телефоном уже существует!',
    });
  });

  it('пробрасывает остальные ошибки создания пользователя', async () => {
    prismaService.user.create.mockRejectedValue(new Error('boom'));

    await expect(repository.registerUser(RELATION_USER)).rejects.toThrow(
      'boom',
    );
  });

  it('сохраняет refresh токен', async () => {
    const data = {
      id: 'jti-1',
      userId: 'user-1',
      tokenHash: 'hash-1',
      expiresAt: new Date('2026-12-17T00:00:00.000Z'),
    };
    prismaService.refreshToken.create.mockResolvedValue(data);

    await repository.createRefreshToken(data);

    expect(prismaService.refreshToken.create).toHaveBeenCalledWith({ data });
  });

  it('ротирует refresh: отзывает старый и создаёт новый в транзакции', async () => {
    const now = new Date('2026-12-16T00:00:00.000Z');
    const next = {
      id: 'jti-2',
      userId: 'user-1',
      tokenHash: 'hash-2',
      expiresAt: new Date('2026-12-17T00:00:00.000Z'),
    };
    tx.refreshToken.updateMany.mockResolvedValue({ count: 1 });
    tx.refreshToken.create.mockResolvedValue(next);

    await expect(
      repository.rotateRefreshToken({
        oldId: 'jti-1',
        oldTokenHash: 'hash-1',
        userId: 'user-1',
        now,
        next,
      }),
    ).resolves.toBe(true);

    expect(prismaService.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.refreshToken.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'jti-1',
        userId: 'user-1',
        tokenHash: 'hash-1',
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: { revokedAt: now },
    });
    expect(tx.refreshToken.create).toHaveBeenCalledWith({ data: next });
  });

  it.each([
    ['уже отозван', { count: 0 }],
    ['не найден', { count: 0 }],
    ['истёк', { count: 0 }],
  ])('не выдаёт новый refresh, если старый %s', async (_label, result) => {
    const now = new Date('2026-12-16T00:00:00.000Z');
    tx.refreshToken.updateMany.mockResolvedValue(result);

    await expect(
      repository.rotateRefreshToken({
        oldId: 'jti-1',
        oldTokenHash: 'hash-1',
        userId: 'user-1',
        now,
        next: {
          id: 'jti-2',
          userId: 'user-1',
          tokenHash: 'hash-2',
          expiresAt: new Date('2026-12-17T00:00:00.000Z'),
        },
      }),
    ).resolves.toBe(false);

    expect(tx.refreshToken.create).not.toHaveBeenCalled();
  });

  it('отзывает refresh токен по хешу', async () => {
    prismaService.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    await repository.revokeRefreshTokenByHash('hash-1');

    expect(prismaService.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { tokenHash: 'hash-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
