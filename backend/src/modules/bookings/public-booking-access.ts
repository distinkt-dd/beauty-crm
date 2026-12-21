import { NotFoundException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import type { TBooking } from '../../common/types/booking.js';
import type { TPublicBooking } from '../../common/types/public-booking.js';
const SECRET = /^[A-Za-z0-9_-]{43}$/;
const BOOKING_ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const PUBLIC_ACCESS_TTL = 7 * 24 * 60 * 60 * 1000;
function digest(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}
export function issuePublicAccess(now = Date.now()) {
  const secret = randomBytes(32).toString('base64url');
  return {
    secret,
    publicAccessTokenHash: digest(secret),
    publicAccessExpiresAt: new Date(now + PUBLIC_ACCESS_TTL),
  };
}
export function publicAccessNotFound(): NotFoundException {
  return new NotFoundException(
    'Код доступа не найден или срок его действия истёк.',
  );
}
export function parsePublicAccess(bookingId: string, authorization: unknown) {
  if (
    !BOOKING_ID.test(bookingId) ||
    typeof authorization !== 'string' ||
    !authorization.startsWith('Bearer ') ||
    !SECRET.test(authorization.slice(7))
  )
    throw publicAccessNotFound();
  return digest(authorization.slice(7));
}
export function toPublicBooking(booking: TBooking): TPublicBooking {
  const {
    id,
    serviceId,
    serviceName,
    servicePrice,
    serviceDurationMinutes,
    masterId,
    masterName,
    date,
    startTime,
    status,
  } = booking;
  return {
    id,
    serviceId,
    serviceName,
    servicePrice,
    serviceDurationMinutes,
    masterId,
    masterName: masterName.includes('@') ? 'Мастер' : masterName,
    date,
    startTime,
    status,
  };
}
