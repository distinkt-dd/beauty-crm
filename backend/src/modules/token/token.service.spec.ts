import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash } from 'node:crypto';
import { TokenService } from './token.service.js';

describe('TokenService', () => {
  let service: TokenService;
  let jwtService: JwtService;

  beforeAll(() => {
    process.env.JWT_SECRET = 'unit-test-secret-at-least-16-chars';
    process.env.JWT_ACCESS_TTL_SECONDS = '900';
    process.env.JWT_REFRESH_TTL_SECONDS = '3600';
  });

  beforeEach(() => {
    jwtService = new JwtService();
    service = new TokenService(jwtService);
  });

  it('генерирует access токен с типом access и jti', async () => {
    const token = await service.generateAccessToken({
      id: 'user-123',
      email: 'user@example.com',
    });

    const payload = await jwtService.verifyAsync(token, {
      secret: process.env.JWT_SECRET,
    });

    expect(payload).toMatchObject({
      sub: 'user-123',
      email: 'user@example.com',
      type: 'access',
    });
    expect(typeof payload.jti).toBe('string');
    expect(payload.exp - payload.iat).toBe(900);
  });

  it('генерирует refresh токен, сохраняет jti, хеш и срок действия', async () => {
    const before = Date.now();
    const result = await service.generateRefreshToken({
      id: 'user-123',
      email: 'user@example.com',
    });

    const payload = await jwtService.verifyAsync(result.token, {
      secret: process.env.JWT_SECRET,
    });

    expect(payload).toMatchObject({
      sub: 'user-123',
      email: 'user@example.com',
      type: 'refresh',
      jti: result.jti,
    });
    expect(payload.exp - payload.iat).toBe(3600);
    expect(result.tokenHash).toBe(
      createHash('sha256').update(result.token).digest('hex'),
    );
    expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(
      before + 3600 * 1000,
    );
  });

  it('проверяет refresh токен и возвращает payload', async () => {
    const generated = await service.generateRefreshToken({
      id: 'user-123',
      email: 'user@example.com',
    });

    await expect(service.verifyRefreshToken(generated.token)).resolves.toEqual(
      expect.objectContaining({
        sub: 'user-123',
        email: 'user@example.com',
        type: 'refresh',
        jti: generated.jti,
      }),
    );
  });

  it('не принимает access токен как refresh', async () => {
    const accessToken = await service.generateAccessToken({
      id: 'user-123',
      email: 'user@example.com',
    });

    await expect(service.verifyRefreshToken(accessToken)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('не принимает повреждённый refresh токен', async () => {
    await expect(service.verifyRefreshToken('not-a-jwt')).rejects.toMatchObject(
      {
        name: 'JsonWebTokenError',
      },
    );
  });

  it('не принимает refresh токен с истёкшим сроком', async () => {
    const expired = await jwtService.signAsync(
      {
        sub: 'user-123',
        email: 'user@example.com',
        type: 'refresh',
      },
      {
        secret: process.env.JWT_SECRET,
        expiresIn: -60,
        jwtid: 'expired-jti',
      },
    );

    await expect(service.verifyRefreshToken(expired)).rejects.toMatchObject({
      name: 'TokenExpiredError',
    });
  });
});
