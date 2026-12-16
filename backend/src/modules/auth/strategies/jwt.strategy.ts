import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { getJwtSecret } from '../../../common/config/env.js';
import { AuthRepository } from '../repositories/auth.repository.js';

export function readCookie(req: Request, name: string): string | null {
  const prefix = `${name}=`;
  const cookie = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie ? cookie.slice(prefix.length) || null : null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authRepository: AuthRepository) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => readCookie(req, 'access_token'),
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: getJwtSecret(),
    });
  }

  async validate(payload: { sub?: unknown; type?: unknown }) {
    if (
      payload.type !== 'access' ||
      typeof payload.sub !== 'string' ||
      !payload.sub
    ) {
      throw new UnauthorizedException('Вы не вошли в аккаунт!');
    }

    const user = await this.authRepository.findPublicUserById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Вы не вошли в аккаунт!');
    }

    return user;
  }
}
