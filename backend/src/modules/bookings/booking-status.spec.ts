import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { BookingStatus } from '../../generated/prisma/client.js';
import {
  assertBookingStatusTransition,
  canPublicChangeBooking,
} from './booking-status.js';

describe('booking status transitions', () => {
  it('confirms, completes, cancels and marks a no-show according to state', () => {
    expect(() =>
      assertBookingStatusTransition(
        BookingStatus.CREATED,
        BookingStatus.CONFIRMED,
      ),
    ).not.toThrow();
    expect(() =>
      assertBookingStatusTransition(
        BookingStatus.CONFIRMED,
        BookingStatus.COMPLETED,
      ),
    ).not.toThrow();
    for (const active of [BookingStatus.CREATED, BookingStatus.CONFIRMED]) {
      for (const next of [BookingStatus.CANCELLED, BookingStatus.NO_SHOW]) {
        expect(() => assertBookingStatusTransition(active, next)).not.toThrow();
      }
      expect(canPublicChangeBooking(active)).toBe(true);
    }
  });

  it('cannot skip confirmation or reopen a terminal booking; same status is a no-op', () => {
    expect(() =>
      assertBookingStatusTransition(
        BookingStatus.CREATED,
        BookingStatus.COMPLETED,
      ),
    ).toThrow(BadRequestException);
    for (const terminal of [
      BookingStatus.COMPLETED,
      BookingStatus.CANCELLED,
      BookingStatus.NO_SHOW,
    ]) {
      expect(() =>
        assertBookingStatusTransition(terminal, BookingStatus.CONFIRMED),
      ).toThrow(BadRequestException);
      expect(() =>
        assertBookingStatusTransition(terminal, terminal),
      ).not.toThrow();
      expect(canPublicChangeBooking(terminal)).toBe(false);
    }
  });
});
