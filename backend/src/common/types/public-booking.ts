import type { BookingStatus } from '../../generated/prisma/client.js';
import type { TBooking, TBookingWindow } from './booking.js';
import type { TService } from './service.js';

export type TPublicSalonMaster = {
  id: string;
  name: string;
  showcasePhotos: Array<{
    id: string;
    url: string;
  }>;
};

export type TPublicSalon = {
  id: string;
  name: string;
  slug: string;
  bookingStepMinutes: number;
  timezone: string;
  canCreateBookings: boolean;
  services: TService[];
  masters: TPublicSalonMaster[];
};

export type TPublicBookingSlot = {
  id: string;
  masterId: string | null;
  date: string;
  startTime: string;
  serviceDurationMinutes: number;
  status: BookingStatus;
};

export type TPublicSchedule = {
  stepMinutes: number;
  timezone: string;
  windows: TBookingWindow[];
  bookings: TPublicBookingSlot[];
};

export type TPublicBooking = Pick<
  TBooking,
  | 'id'
  | 'serviceId'
  | 'serviceName'
  | 'servicePrice'
  | 'serviceDurationMinutes'
  | 'masterId'
  | 'masterName'
  | 'date'
  | 'startTime'
  | 'status'
>;

export type TPublicBookingReceipt = TPublicBooking & {
  accessCode: string;
  accessExpiresAt: Date;
};
