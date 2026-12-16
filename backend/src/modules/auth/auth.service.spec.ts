import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';
import { TUserPublic } from '../../common/types/user.js';
import { TokenService } from '../token/token.service.js';
import { AuthService } from './auth.service.js';
import { AuthRepository } from './repositories/auth.repository.js';

const REGISTRATION = {
  email: 'dmitry@example.com',
  phone: '+79991234567',
  password: 'password123',
};

const CREATED_USER: TUserPublic = {
  id: '2f1c6a52-6f9f-4a4e-9b1f-9d1c1e0b8a11',
  email: REGISTRATION.email,
  phone: REGISTRATION.phone,
  createdAt: new Date('2026-11-18T10:00:00.000Z'),
};

const REFRESH_EXPIRES_AT = new Date('2026-12-17T10:00:00.000Z');

const GENERATED_REFRESH = {
  token: 'refresh-token',
  jti: 'refresh-jti',
  tokenHash: 'refresh-hash',
  expiresAt: REFRESH_EXPIRES_AT,
};

describe('AuthService', () => {
  let service: AuthService;

  const tokenService = {
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
    verifyRefreshToken: vi.fn(),
    hashToken: vi.fn(),
  };

  const authRepository = {
    registerUser: vi.fn(),
    getExistingUser: vi.fn(),
    findPublicUserById: vi.fn(),
    createRefreshToken: vi.fn(),
    rotateRefreshToken: vi.fn(),
    revokeRefreshTokenByHash: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AuthRepository, useValue: authRepository },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('не выдаёт токены при неверном пароле', async () => {
      const passwordHash = await argon2.hash('другой-пароль');
      authRepository.getExistingUser.mockResolvedValue({
        ...CREATED_USER,
        password: passwordHash,
      });

      await expect(service.login(REGISTRATION)).rejects.toMatchObject({
        status: 401,
        message: 'Не правильный email или пароль!',
      });

      expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
      expect(tokenService.generateRefreshToken).not.toHaveBeenCalled();
    });

    it('не выдаёт токены, если пользователь не найден', async () => {
      authRepository.getExistingUser.mockResolvedValue(null);

      await expect(service.login(REGISTRATION)).rejects.toMatchObject({
        status: 401,
        message: 'Не правильный email или пароль!',
      });

      expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
      expect(tokenService.generateRefreshToken).not.toHaveBeenCalled();
    });

    it('выдаёт пару access/refresh токенов и сохраняет refresh', async () => {
      const passwordHash = await argon2.hash(REGISTRATION.password);
      authRepository.getExistingUser.mockResolvedValue({
        ...CREATED_USER,
        password: passwordHash,
      });
      tokenService.generateAccessToken.mockResolvedValue('access-token');
      tokenService.generateRefreshToken.mockResolvedValue(GENERATED_REFRESH);

      const result = await service.login(REGISTRATION);

      expect(tokenService.generateAccessToken).toHaveBeenCalledWith({
        id: CREATED_USER.id,
        email: CREATED_USER.email,
      });
      expect(tokenService.generateRefreshToken).toHaveBeenCalledWith({
        id: CREATED_USER.id,
        email: CREATED_USER.email,
      });
      expect(authRepository.createRefreshToken).toHaveBeenCalledWith({
        id: GENERATED_REFRESH.jti,
        userId: CREATED_USER.id,
        tokenHash: GENERATED_REFRESH.tokenHash,
        expiresAt: REFRESH_EXPIRES_AT,
      });
      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        refreshExpiresAt: REFRESH_EXPIRES_AT,
        user: CREATED_USER,
      });
    });
  });

  describe('register', () => {
    it('создаёт пользователя и возвращает только публичные поля', async () => {
      authRepository.registerUser.mockResolvedValue(CREATED_USER);

      await expect(service.register(REGISTRATION)).resolves.toEqual(
        CREATED_USER,
      );

      expect(authRepository.registerUser).toHaveBeenCalledWith({
        email: REGISTRATION.email,
        phone: REGISTRATION.phone,
        hashPassword: expect.any(String),
      });
    });

    it('хеширует пароль через argon2, а не хранит его в открытом виде', async () => {
      authRepository.registerUser.mockResolvedValue(CREATED_USER);

      await service.register(REGISTRATION);

      const { hashPassword } = authRepository.registerUser.mock.calls[0][0];

      expect(hashPassword).not.toBe(REGISTRATION.password);
      expect(hashPassword).toMatch(/^\$argon2(id|i|d)\$/);
      await expect(
        argon2.verify(hashPassword, REGISTRATION.password),
      ).resolves.toBe(true);
      await expect(argon2.verify(hashPassword, 'другой-пароль')).resolves.toBe(
        false,
      );
    });

    it('создаёт разные хеши для одинаковых паролей', async () => {
      authRepository.registerUser.mockResolvedValue(CREATED_USER);

      await service.register(REGISTRATION);
      await service.register(REGISTRATION);

      const firstHash =
        authRepository.registerUser.mock.calls[0][0].hashPassword;
      const secondHash =
        authRepository.registerUser.mock.calls[1][0].hashPassword;

      expect(firstHash).not.toBe(secondHash);
    });

    it('пробрасывает ConflictException, если email уже занят', async () => {
      authRepository.registerUser.mockRejectedValue(
        new ConflictException('Пользователь с таким email уже существует!'),
      );

      await expect(service.register(REGISTRATION)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('refresh', () => {
    it('отклоняет запрос без refresh токена', async () => {
      await expect(service.refresh(undefined)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('отклоняет токен, который не прошёл проверку', async () => {
      tokenService.verifyRefreshToken.mockRejectedValue(
        new UnauthorizedException('Refresh токен недействителен или истёк!'),
      );

      await expect(service.refresh('bad-token')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(authRepository.rotateRefreshToken).not.toHaveBeenCalled();
    });

    it('отклоняет refresh, если пользователь больше не существует', async () => {
      tokenService.verifyRefreshToken.mockResolvedValue({
        sub: CREATED_USER.id,
        email: CREATED_USER.email,
        type: 'refresh',
        jti: 'old-jti',
      });
      authRepository.findPublicUserById.mockResolvedValue(null);

      await expect(service.refresh('old-refresh')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(authRepository.rotateRefreshToken).not.toHaveBeenCalled();
    });

    it('ротирует refresh токен и выдаёт новую пару', async () => {
      tokenService.verifyRefreshToken.mockResolvedValue({
        sub: CREATED_USER.id,
        email: CREATED_USER.email,
        type: 'refresh',
        jti: 'old-jti',
      });
      authRepository.findPublicUserById.mockResolvedValue(CREATED_USER);
      tokenService.hashToken.mockReturnValue('old-hash');
      tokenService.generateRefreshToken.mockResolvedValue(GENERATED_REFRESH);
      authRepository.rotateRefreshToken.mockResolvedValue(true);
      tokenService.generateAccessToken.mockResolvedValue('new-access-token');

      const result = await service.refresh('old-refresh');

      expect(tokenService.verifyRefreshToken).toHaveBeenCalledWith(
        'old-refresh',
      );
      expect(authRepository.rotateRefreshToken).toHaveBeenCalledWith({
        oldId: 'old-jti',
        oldTokenHash: 'old-hash',
        userId: CREATED_USER.id,
        now: expect.any(Date),
        next: {
          id: GENERATED_REFRESH.jti,
          userId: CREATED_USER.id,
          tokenHash: GENERATED_REFRESH.tokenHash,
          expiresAt: REFRESH_EXPIRES_AT,
        },
      });
      expect(result).toEqual({
        accessToken: 'new-access-token',
        refreshToken: 'refresh-token',
        refreshExpiresAt: REFRESH_EXPIRES_AT,
        user: CREATED_USER,
      });
    });

    it('отклоняет повторно использованный или отозванный refresh токен', async () => {
      tokenService.verifyRefreshToken.mockResolvedValue({
        sub: CREATED_USER.id,
        email: CREATED_USER.email,
        type: 'refresh',
        jti: 'old-jti',
      });
      authRepository.findPublicUserById.mockResolvedValue(CREATED_USER);
      tokenService.hashToken.mockReturnValue('old-hash');
      tokenService.generateRefreshToken.mockResolvedValue(GENERATED_REFRESH);
      authRepository.rotateRefreshToken.mockResolvedValue(false);

      await expect(service.refresh('old-refresh')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(tokenService.generateAccessToken).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('отзывает refresh токен по хешу', async () => {
      tokenService.hashToken.mockReturnValue('hash');

      await service.logout('refresh-token');

      expect(authRepository.revokeRefreshTokenByHash).toHaveBeenCalledWith(
        'hash',
      );
    });

    it('ничего не делает без refresh токена', async () => {
      await service.logout(undefined);

      expect(authRepository.revokeRefreshTokenByHash).not.toHaveBeenCalled();
    });
  });
});
