import { Test, TestingModule } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { TUserPublic } from '../../common/types/user.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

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

describe('AuthController', () => {
  let controller: AuthController;

  const authService = {
    register: vi.fn(),
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'unit-test-secret-at-least-16-chars';

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('передаёт dto в AuthService.register и возвращает результат', async () => {
    authService.register.mockResolvedValue(CREATED_USER);

    await expect(controller.register(REGISTRATION)).resolves.toEqual(
      CREATED_USER,
    );
    expect(authService.register).toHaveBeenCalledWith(REGISTRATION);
  });

  it('не перехватывает ошибку регистрации', async () => {
    authService.register.mockRejectedValue(new Error('boom'));

    await expect(controller.register(REGISTRATION)).rejects.toThrow('boom');
  });

  it('при логине ставит httpOnly access и refresh cookie', async () => {
    authService.login.mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      refreshExpiresAt: REFRESH_EXPIRES_AT,
      user: CREATED_USER,
    });

    const response = { cookie: vi.fn(), clearCookie: vi.fn() };
    const result = await controller.login(
      REGISTRATION,
      response as unknown as Response,
    );

    expect(authService.login).toHaveBeenCalledWith(REGISTRATION);
    expect(result).toEqual({ user: CREATED_USER });
    expect(response.cookie).toHaveBeenCalledWith(
      'access_token',
      'access-token',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
        maxAge: expect.any(Number),
      }),
    );
    expect(response.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-token',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'strict',
        path: '/auth',
        maxAge: expect.any(Number),
      }),
    );
  });

  it('при refresh читает cookie, ротирует токены и возвращает пользователя', async () => {
    authService.refresh.mockResolvedValue({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
      refreshExpiresAt: REFRESH_EXPIRES_AT,
      user: CREATED_USER,
    });

    const request = {
      cookies: { refresh_token: 'old-refresh-token' },
      headers: {},
    } as unknown as Request;
    const response = { cookie: vi.fn(), clearCookie: vi.fn() };

    const result = await controller.refresh(
      request,
      response as unknown as Response,
    );

    expect(authService.refresh).toHaveBeenCalledWith('old-refresh-token');
    expect(result).toEqual({ user: CREATED_USER });
    expect(response.cookie).toHaveBeenCalledWith(
      'access_token',
      'new-access-token',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
    expect(response.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'new-refresh-token',
      expect.objectContaining({ httpOnly: true, path: '/auth' }),
    );
  });

  it('при refresh умеет читать refresh cookie из заголовка', async () => {
    authService.refresh.mockResolvedValue({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
      refreshExpiresAt: REFRESH_EXPIRES_AT,
      user: CREATED_USER,
    });

    const request = {
      cookies: {},
      headers: { cookie: 'foo=bar; refresh_token=header-refresh-token' },
    } as unknown as Request;
    const response = { cookie: vi.fn(), clearCookie: vi.fn() };

    await controller.refresh(request, response as unknown as Response);

    expect(authService.refresh).toHaveBeenCalledWith('header-refresh-token');
  });

  it('при logout отзывает refresh и очищает обе cookie', async () => {
    authService.logout.mockResolvedValue(undefined);

    const request = {
      cookies: { refresh_token: 'refresh-token' },
      headers: {},
    } as unknown as Request;
    const response = { cookie: vi.fn(), clearCookie: vi.fn() };

    await controller.logout(request, response as unknown as Response);

    expect(authService.logout).toHaveBeenCalledWith('refresh-token');
    expect(response.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
    expect(response.clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.objectContaining({ httpOnly: true, path: '/auth' }),
    );
  });
});
