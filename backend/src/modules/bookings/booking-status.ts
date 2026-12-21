import { BadRequestException } from '@nestjs/common';
import { BookingStatus } from '../../generated/prisma/client.js';

const transitions: Record<BookingStatus, readonly BookingStatus[]> = {
  CREATED: [
    BookingStatus.CONFIRMED,
    BookingStatus.CANCELLED,
    BookingStatus.NO_SHOW,
  ],
  CONFIRMED: [
    BookingStatus.COMPLETED,
    BookingStatus.CANCELLED,
    BookingStatus.NO_SHOW,
  ],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export function assertBookingStatusTransition(
  from: BookingStatus,
  to: BookingStatus,
): void {
  if (from !== to && !transitions[from].includes(to)) {
    throw new BadRequestException(
      'Недопустимый переход между статусами записи',
    );
  }
}

export function canPublicChangeBooking(status: BookingStatus): boolean {
  return status === BookingStatus.CREATED || status === BookingStatus.CONFIRMED;
}
