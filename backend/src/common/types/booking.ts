import type {
  BookingStatus,
  SalonRole,
} from '../../generated/prisma/client.js';

export type TBooking = {
  id: string;
  salonId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  serviceId: string | null;
  serviceName: string;
  servicePrice: number;
  serviceDurationMinutes: number;
  masterId: string | null;
  masterName: string;
  date: string;
  startTime: string;
  wishes: string | null;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type TBookingWindow = {
  id: string;
  salonId: string;
  masterId: string;
  masterName: string;
  date: string;
  startTime: string;
  endTime: string;
  createdAt: Date;
  updatedAt: Date;
};

export type TMasterBookingWindowLimits = {
  masterId: string;
  masterName: string;
  overrideMin: number | null;
  overrideMax: number | null;
  effectiveMin: number;
  effectiveMax: number;
};

export type TBookingWindowLimits = {
  role: SalonRole;
  globalMin: number;
  globalMax: number;
  bookingStepMinutes: number;
  timezone: string;
  masters: TMasterBookingWindowLimits[];
};
