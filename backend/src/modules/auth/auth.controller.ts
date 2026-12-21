import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import {
  getAccessTokenTtlSeconds,
  getRefreshTokenTtlSeconds,
  isProduction,
} from '../../common/config/env.js';
import type { TTokenPair, TUserPublic } from '../../common/types/user.js';
import { ApiRate } from '../../common/guards/api-rate.guard.js';
import { AuthService } from './auth.service.js';
import { LoginUserDto } from './dto/login-user.dto.js';
import { RegistrationUserDto } from './dto/registration-user.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { readCookie } from './strategies/jwt.strategy.js';

const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';
const REFRESH_COOKIE_PATH = '/';
const LEGACY_REFRESH_COOKIE_PATH = '/auth';

function baseCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction(),
    sameSite: 'strict',
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiRate('register')
  @Post('register')
  @HttpCode(201)
  register(@Body() dto: RegistrationUserDto) {
    return this.authService.register(dto);
  }

  @ApiRate('login')
  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginUserDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, user, ...tokens } = await this.authService.login(dto);
    this.setAuthCookies(res, { accessToken, ...tokens });
    return { user };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken =
      req.cookies?.[REFRESH_COOKIE] ?? readCookie(req, REFRESH_COOKIE);
    const { user, ...tokens } = await this.authService.refresh(refreshToken);
    this.setAuthCookies(res, tokens);
    return { user };
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken =
      req.cookies?.[REFRESH_COOKIE] ?? readCookie(req, REFRESH_COOKIE);
    await this.authService.logout(refreshToken);
    res.clearCookie(ACCESS_COOKIE, { ...baseCookieOptions(), path: '/' });
    res.clearCookie(REFRESH_COOKIE, {
      ...baseCookieOptions(),
      path: REFRESH_COOKIE_PATH,
    });
    res.clearCookie(REFRESH_COOKIE, {
      ...baseCookieOptions(),
      path: LEGACY_REFRESH_COOKIE_PATH,
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: Request & { user: TUserPublic }) {
    return req.user;
  }

  private setAuthCookies(res: Response, tokens: TTokenPair): void {
    res.clearCookie(REFRESH_COOKIE, {
      ...baseCookieOptions(),
      path: LEGACY_REFRESH_COOKIE_PATH,
    });
    res.cookie(ACCESS_COOKIE, tokens.accessToken, {
      ...baseCookieOptions(),
      path: '/',
      maxAge: getAccessTokenTtlSeconds() * 1000,
    });
    res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
      ...baseCookieOptions(),
      path: REFRESH_COOKIE_PATH,
      maxAge: getRefreshTokenTtlSeconds() * 1000,
    });
  }
}
