import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { TBooking } from '../../common/types/booking.js';
import { BookingStatus } from '../../generated/prisma/client.js';
import { BookingsService } from './bookings.service.js';
import {
  issuePublicAccess,
  parsePublicAccess,
} from './public-booking-access.js';
import { PublicBookingsRateGuard } from './public-bookings-rate.guard.js';
import type { BookingsRepository } from './repositories/bookings.repository.js';

const ID = 'd40a7016-348c-43e8-8903-93ea06f174eb';
const now = new Date();
const row: TBooking = {
  id: ID,
  salonId: 'salon-test',
  clientName: 'Demo Client',
  clientPhone: '+79991234567',
  clientEmail: 'demo@example.test',
  serviceId: 'service-test',
  serviceName: 'Test service',
  servicePrice: 500,
  serviceDurationMinutes: 45,
  masterId: 'master-test',
  masterName: 'master@example.test',
  date: '2099-01-01',
  startTime: '12:00',
  status: BookingStatus.CREATED,
  wishes: 'private note',
  createdAt: now,
  updatedAt: now,
};

function requestContext(method: string, ip: string, clientPhone?: string) {
  const res = { setHeader: vi.fn() };
  const req = { method, ip, body: { clientPhone }, socket: {} };
  const context = {
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ExecutionContext;
  return { context, res };
}

describe('public booking capability', () => {
  it('creates independent credentials, stores only a digest and sets expiry', () => {
    const access = issuePublicAccess(0);
    expect(access.secret).not.toBe(issuePublicAccess(0).secret);
    expect(access.publicAccessTokenHash).not.toContain(access.secret);
    expect(parsePublicAccess(ID, 'Bearer ' + access.secret)).toBe(
      access.publicAccessTokenHash,
    );
    expect(access.publicAccessExpiresAt.getTime()).toBe(
      7 * 24 * 60 * 60 * 1000,
    );
  });

  it('requires access for reads and updates, then returns only booking details', async () => {
    const access = issuePublicAccess();
    const findBookingWithPublicAccess = vi.fn().mockResolvedValue(row);
    const service = new BookingsService({
      findBookingWithPublicAccess,
    } as unknown as BookingsRepository);
    await expect(
      service.getPublicBooking('demo', ID, undefined),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      service.updatePublicBooking(
        'demo',
        ID,
        { status: BookingStatus.CANCELLED },
        '+79991234567',
      ),
    ).rejects.toMatchObject({ status: 404 });
    expect(findBookingWithPublicAccess).not.toHaveBeenCalled();
    const result = await service.getPublicBooking(
      'demo',
      ID,
      'Bearer ' + access.secret,
    );
    expect(findBookingWithPublicAccess).toHaveBeenCalledExactlyOnceWith(
      'demo',
      ID,
      access.publicAccessTokenHash,
      expect.any(Date),
    );
    expect(result.id).toBe(ID);
    expect(result.masterName).not.toContain('@');
    for (const key of [
      'clientPhone',
      'clientEmail',
      'clientName',
      'wishes',
      'accessCode',
      'publicAccessTokenHash',
    ]) {
      expect(result).not.toHaveProperty(key);
    }
    findBookingWithPublicAccess.mockResolvedValue(null);
    await expect(
      service.getPublicBooking('demo', ID, 'Bearer ' + access.secret),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('applies the same expiry and tenant scope in the repository query', async () => {
    const { BookingsRepository: Repository } =
      await import('./repositories/bookings.repository.js');
    const findFirst = vi.fn().mockResolvedValue(null);
    const repository = new Repository({ booking: { findFirst } } as never);
    const access = issuePublicAccess();
    await repository.findBookingWithPublicAccess(
      'salon-demo',
      ID,
      access.publicAccessTokenHash,
      now,
    );
    expect(findFirst.mock.calls[0]?.[0]).toMatchObject({
      where: {
        id: ID,
        salon: { slug: 'salon-demo' },
        publicAccessTokenHash: access.publicAccessTokenHash,
        publicAccessExpiresAt: { gt: now },
      },
    });
  });

  it('caps reads per client IP and returns a no-store response and retry delay', () => {
    const guard = new PublicBookingsRateGuard();
    const { context, res } = requestContext('GET', '192.0.2.1');
    for (let n = 0; n < 60; n++) expect(guard.canActivate(context)).toBe(true);
    expect(() => guard.canActivate(context)).toThrow(
      expect.objectContaining({ status: 429 }),
    );
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.setHeader).toHaveBeenCalledWith(
      'Retry-After',
      expect.any(String),
    );
  });

  it('normalizes the phone for the creation limit across IPs', () => {
    const guard = new PublicBookingsRateGuard();
    for (let n = 0; n < 5; n++)
      expect(
        guard.canActivate(
          requestContext('POST', '192.0.2.' + n, '8 999 123-45-67').context,
        ),
      ).toBe(true);
    expect(() =>
      guard.canActivate(
        requestContext('POST', '198.51.100.1', '+79991234567').context,
      ),
    ).toThrow(expect.objectContaining({ status: 429 }));
  });
});
