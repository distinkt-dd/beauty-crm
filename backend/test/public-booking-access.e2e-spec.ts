import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { TBooking } from '../src/common/types/booking.js';
import { BookingStatus } from '../src/generated/prisma/client.js';
import { BookingsService } from '../src/modules/bookings/bookings.service.js';
import { issuePublicAccess } from '../src/modules/bookings/public-booking-access.js';
import { PublicBookingsController } from '../src/modules/bookings/public-bookings.controller.js';
import { PublicBookingsRateGuard } from '../src/modules/bookings/public-bookings-rate.guard.js';
import { BookingsRepository } from '../src/modules/bookings/repositories/bookings.repository.js';

describe('public booking access HTTP', () => {
  let app: INestApplication<App>;
  const access = issuePublicAccess();
  const id = 'd40a7016-348c-43e8-8903-93ea06f174eb';
  const base = '/public/salons/demo/bookings';
  const booking: TBooking = {
    id,
    salonId: 'demo-id',
    clientName: 'Demo Client',
    clientPhone: '+79991234567',
    clientEmail: 'demo@example.test',
    serviceId: 'service-id',
    serviceName: 'Service',
    servicePrice: 100,
    serviceDurationMinutes: 45,
    masterId: 'master-id',
    masterName: 'Master',
    date: '2099-01-01',
    startTime: '10:00',
    wishes: 'private',
    status: BookingStatus.CREATED,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const repo = {
    findBookingWithPublicAccess: vi.fn(
      (slug: string, key: string, hash: string) =>
        slug === 'demo' && key === id && hash === access.publicAccessTokenHash
          ? booking
          : null,
    ),
    findSalonBySlug: vi.fn().mockResolvedValue({ id: 'demo-id' }),
    updateBooking: vi
      .fn()
      .mockResolvedValue({ ...booking, status: BookingStatus.CANCELLED }),
  };
  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      controllers: [PublicBookingsController],
      providers: [
        BookingsService,
        PublicBookingsRateGuard,
        { provide: BookingsRepository, useValue: repo },
      ],
    }).compile();
    app = fixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
  });

  it('does not expose phone lookup or phone-authorized updates', async () => {
    await request(app.getHttpServer())
      .get(base)
      .query({ phone: booking.clientPhone })
      .expect(404);
    await request(app.getHttpServer())
      .patch(base + '/' + id)
      .send({ clientPhone: booking.clientPhone, status: 'CANCELLED' })
      .expect(404);
    expect(repo.updateBooking).not.toHaveBeenCalled();
  });

  it('permits a scoped credential and exposes only public fields', async () => {
    const auth = 'Bearer ' + access.secret;
    const get = await request(app.getHttpServer())
      .get(base + '/' + id)
      .set('Authorization', auth)
      .expect('Cache-Control', 'no-store')
      .expect(200);
    expect(get.body).toMatchObject({ id, status: 'CREATED' });
    expect(Object.keys(get.body).sort()).toEqual([
      'date',
      'id',
      'masterId',
      'masterName',
      'serviceDurationMinutes',
      'serviceId',
      'serviceName',
      'servicePrice',
      'startTime',
      'status',
    ]);
    await request(app.getHttpServer())
      .get('/public/salons/other/bookings/' + id)
      .set('Authorization', auth)
      .expect(404);
    const patch = await request(app.getHttpServer())
      .patch(base + '/' + id)
      .set('Authorization', auth)
      .send({ status: 'CANCELLED' })
      .expect('Cache-Control', 'no-store')
      .expect(200);
    expect(patch.body.status).toBe('CANCELLED');
    expect(patch.body).not.toHaveProperty('clientPhone');
  });
});
