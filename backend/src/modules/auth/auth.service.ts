import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import {
  TTokenPair,
  TUserPublic,
  TUserResponse,
} from '../../common/types/user.js';
import { TokenService } from '../token/token.service.js';
import { LoginUserDto } from './dto/login-user.dto.js';
import { RegistrationUserDto } from './dto/registration-user.dto.js';
import { AuthRepository } from './repositories/auth.repository.js';

const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,p=4,t=3$4dwo6uFzCwmYKlkvaVa+Ig$rw9e+AZ3gh1HrwAJVi4s0b1MWwE15JDdWE/O96sB/gc';

const INVALID_REFRESH_MESSAGE = 'Refresh токен недействителен или истёк!';
const NOT_AUTHENTICATED_MESSAGE = 'Вы не вошли в аккаунт!';

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly tokenService: TokenService,
  ) {}

  private async hashingPassword(password: string): Promise<string> {
    return await argon2.hash(password);
  }

  async login(dto: LoginUserDto): Promise<TUserResponse> {
    const findUser = await this.authRepository.getExistingUser(dto.email);

    const passwordHash = findUser?.password ?? DUMMY_PASSWORD_HASH;

    const isPasswordValid = await argon2.verify(passwordHash, dto.password);

    if (!findUser || !isPasswordValid) {
      throw new UnauthorizedException('Не правильный email или пароль!');
    }

    const tokens = await this.issueTokens({
      id: findUser.id,
      email: findUser.email,
      phone: findUser.phone,
      createdAt: findUser.createdAt,
    });

    return {
      ...tokens,
      user: {
        id: findUser.id,
        email: findUser.email,
        phone: findUser.phone,
        createdAt: findUser.createdAt,
      },
    };
  }

  async register(dto: RegistrationUserDto): Promise<TUserPublic> {
    const hashPassword = await this.hashingPassword(dto.password);
    return this.authRepository.registerUser({
      email: dto.email,
      phone: dto.phone,
      hashPassword,
    });
  }

  async refresh(
    refreshToken: string | null | undefined,
  ): Promise<TUserResponse> {
    if (!refreshToken) {
      throw new UnauthorizedException(INVALID_REFRESH_MESSAGE);
    }

    const payload = await this.tokenService.verifyRefreshToken(refreshToken);
    const user = await this.authRepository.findPublicUserById(payload.sub);
    if (!user) {
      throw new UnauthorizedException(NOT_AUTHENTICATED_MESSAGE);
    }

    const now = new Date();
    const nextRefreshToken = await this.tokenService.generateRefreshToken({
      id: user.id,
      email: user.email,
    });

    const rotated = await this.authRepository.rotateRefreshToken({
      oldId: payload.jti,
      oldTokenHash: this.tokenService.hashToken(refreshToken),
      userId: user.id,
      now,
      next: {
        id: nextRefreshToken.jti,
        userId: user.id,
        tokenHash: nextRefreshToken.tokenHash,
        expiresAt: nextRefreshToken.expiresAt,
      },
    });

    if (!rotated) {
      throw new UnauthorizedException(INVALID_REFRESH_MESSAGE);
    }

    const accessToken = await this.tokenService.generateAccessToken({
      id: user.id,
      email: user.email,
    });

    return {
      accessToken,
      refreshToken: nextRefreshToken.token,
      refreshExpiresAt: nextRefreshToken.expiresAt,
      user,
    };
  }

  async logout(refreshToken: string | null | undefined): Promise<void> {
    if (!refreshToken) return;
    await this.authRepository.revokeRefreshTokenByHash(
      this.tokenService.hashToken(refreshToken),
    );
  }

  private async issueTokens(user: TUserPublic): Promise<TTokenPair> {
    const accessToken = await this.tokenService.generateAccessToken({
      id: user.id,
      email: user.email,
    });
    const refreshToken = await this.tokenService.generateRefreshToken({
      id: user.id,
      email: user.email,
    });

    await this.authRepository.createRefreshToken({
      id: refreshToken.jti,
      userId: user.id,
      tokenHash: refreshToken.tokenHash,
      expiresAt: refreshToken.expiresAt,
    });

    return {
      accessToken,
      refreshToken: refreshToken.token,
      refreshExpiresAt: refreshToken.expiresAt,
    };
  }
}
