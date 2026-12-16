import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'node:crypto';
import {
  getAccessTokenTtlSeconds,
  getJwtSecret,
  getRefreshTokenTtlSeconds,
} from '../../common/config/env.js';
import type {
  GeneratedRefreshToken,
  RefreshTokenPayload,
  TokenPayload,
} from './types/token.js';

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService) {}

  async generateAccessToken(payload: TokenPayload): Promise<string> {
    return this.jwtService.signAsync(
      { sub: payload.id, email: payload.email, type: 'access' },
      {
        secret: getJwtSecret(),
        expiresIn: getAccessTokenTtlSeconds(),
        jwtid: randomUUID(),
      },
    );
  }

  async generateRefreshToken(
    payload: TokenPayload,
  ): Promise<GeneratedRefreshToken> {
    const jti = randomUUID();
    const ttlSeconds = getRefreshTokenTtlSeconds();
    const token = await this.jwtService.signAsync(
      { sub: payload.id, email: payload.email, type: 'refresh' },
      {
        secret: getJwtSecret(),
        expiresIn: ttlSeconds,
        jwtid: jti,
      },
    );

    return {
      token,
      jti,
      tokenHash: this.hashToken(token),
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
    };
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    let payload: Partial<RefreshTokenPayload> & { jti?: unknown };
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: getJwtSecret(),
      });
    } catch {
      throw new UnauthorizedException('Refresh токен недействителен или истёк!');
    }

    if (
      payload.type !== 'refresh' ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.jti !== 'string' ||
      !payload.jti
    ) {
      throw new UnauthorizedException('Refresh токен недействителен или истёк!');
    }

    return payload as RefreshTokenPayload;
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
