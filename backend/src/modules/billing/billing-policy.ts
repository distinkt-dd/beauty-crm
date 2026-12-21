import { ForbiddenException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';

export const BOOKINGS_MODULE = 'BOOKINGS';
export const PROMO_LIMIT = 30;
export const PROMO_PRICE_RUB = 999;
export const REGULAR_PRICE_RUB = 2999;
const DAY_MS = 86_400_000;

export function billingEnabled(): boolean {
  return process.env.BOOKING_BILLING_ENABLED === 'true';
}

export function subscriptionActive(activeUntil: Date | null | undefined, now = new Date()): boolean {
  return activeUntil !== null && activeUntil !== undefined && activeUntil > now;
}

export function nextBillingMonth(start: Date): Date {
  const end = new Date(start);
  const day = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const lastDay = new Date(end);
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  end.setUTCDate(Math.min(day, lastDay.getUTCDate()));
  return end;
}

export function renewalAvailable(activeUntil: Date | null | undefined, now: Date): boolean {
  return !activeUntil || activeUntil.getTime() - now.getTime() <= 7 * DAY_MS;
}

export async function assertCanCreateBooking(tx: Prisma.TransactionClient, salonId: string): Promise<void> {
  if (!billingEnabled()) return;
  const subscription = await tx.moduleSubscription.findUnique({
    where: { salonId_moduleCode: { salonId, moduleCode: BOOKINGS_MODULE } },
    select: { activeUntil: true },
  });
  if (!subscriptionActive(subscription?.activeUntil)) {
    throw new ForbiddenException('Для создания новых записей нужна активная подписка на модуль записи.');
  }
}
