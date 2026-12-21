import 'reflect-metadata';
import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { corsOptions } from '../src/common/config/cors.js';
import { ApiRateGuard } from '../src/common/guards/api-rate.guard.js';
import { HealthController } from '../src/health.controller.js';
import { AuthController } from '../src/modules/auth/auth.controller.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { BookingsService } from '../src/modules/bookings/bookings.service.js';
import { PublicBookingsController } from '../src/modules/bookings/public-bookings.controller.js';
import { PublicBookingsRateGuard } from '../src/modules/bookings/public-bookings-rate.guard.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

@Controller('example')
class ExampleController {
  @Get(':id')
  find(): { ok: true } {
    return { ok: true };
  }
}

describe('API request rate limiting over HTTP', () => {
  let app: INestApplication<App>;
  const login = vi.fn();
  const register = vi.fn();
  const api = () => request(app.getHttpServer());

  beforeEach(async () => {
    login.mockReset().mockResolvedValue({
      accessToken: 'example',
      refreshToken: 'example',
      user: {},
    });
    register.mockReset().mockResolvedValue({ ok: true });
    const module = await Test.createTestingModule({
      controllers: [
        ExampleController,
        HealthController,
        AuthController,
        PublicBookingsController,
      ],
      providers: [
        { provide: APP_GUARD, useClass: ApiRateGuard },
        { provide: PrismaService, useValue: {} },
        { provide: AuthService, useValue: { login, register } },
        {
          provide: BookingsService,
          useValue: {
            getPublicSalon: () => ({}),
            getPublicSchedule: () => ({}),
          },
        },
        PublicBookingsRateGuard,
      ],
    }).compile();
    app = module.createNestApplication();
    app.enableCors(corsOptions);
    await app.init();
  });

  afterEach(async () => app?.close());

  it('applies distinct limits to login and registration before handler work', async () => {
    for (let i = 0; i < 12; i++) {
      await api().post('/auth/login').send({}).expect(200);
    }
    await api()
      .post('/auth/login')
      .send({})
      .expect(429)
      .expect('Retry-After', /^[1-9]\d*$/)
      .expect('Cache-Control', 'no-store');
    expect(login).toHaveBeenCalledTimes(12);
    for (let i = 0; i < 5; i++) {
      await api().post('/auth/register').send({}).expect(201);
    }
    await api().post('/auth/register').send({}).expect(429);
    expect(register).toHaveBeenCalledTimes(5);
    await api().get('/example/1').expect(200);
  });

  it('shares a catalog budget across salon slugs and schedules', async () => {
    for (let i = 0; i < 45; i++) {
      await api().get('/public/salons/demo').expect(200);
      await api().get('/public/salons/demo/schedule').expect(200);
    }
    await api().get('/public/salons/other/schedule').expect(429);
    await api().get('/example/2').expect(200);
  });

  it('shares the global budget across routes but never throttles liveness', async () => {
    for (let i = 0; i < 300; i++) {
      await api()
        .get('/example/' + i)
        .expect(200);
    }
    await api().post('/auth/login').send({}).expect(429);
    await api()
      .get('/example/another')
      .set('Origin', 'http://localhost:3000')
      .expect(429)
      .expect('Access-Control-Expose-Headers', 'Retry-After');
    await api()
      .options('/auth/login')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);
    await api().get('/health').expect(200);
    expect(login).not.toHaveBeenCalled();
  }, 15_000);
});
