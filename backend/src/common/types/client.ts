import type { BookingStatus } from '../../generated/prisma/client.js';

export type TClient = {
  clientPhone: string;
  clientName: string;
  clientEmail: string | null;
  notes: string | null;
  visitsCount: number;
  lastVisitDate: string;
  lastVisitTime: string;
  firstVisitDate: string;
  totalSpent: number;
  lastServiceName: string;
  lastMasterName: string;
  masterNames: string[];
};

export type TClientVisit = {
  id: string;
  serviceName: string;
  servicePrice: number;
  masterName: string;
  date: string;
  startTime: string;
  wishes: string | null;
  status: BookingStatus;
};

export type TClientDetail = TClient & {
  bookings: TClientVisit[];
};
