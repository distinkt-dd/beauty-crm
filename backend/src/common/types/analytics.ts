import type {
  BookingStatus,
  SalonRole,
} from '../../generated/prisma/client.js';

export const ANALYTICS_PERIODS = [
  '7d',
  '30d',
  '90d',
  '365d',
  'all',
] as const;

export type TAnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];

export type TAnalyticsGranularity = 'day' | 'month';

export type TAnalyticsPeriodInfo = {
  key: TAnalyticsPeriod;
  from: string;
  to: string;
  granularity: TAnalyticsGranularity;
};

export type TAnalyticsSalon = {
  id: string;
  name: string;
  mastersCount: number;
  servicesCount: number;
  bookingStepMinutes: number;
};

export type TAnalyticsMasterOption = {
  id: string;
  name: string;
};

export type TAnalyticsSummary = {
  totalBookings: number;
  ongoingBookings: number;
  completedBookings: number;
  pricedCompletedBookings: number;
  cancelledBookings: number;
  noShowBookings: number;
  revenue: number;
  averageCheck: number;
  completionRate: number;
  cancellationRate: number;
  noShowRate: number;
};

export type TAnalyticsFunnelStep = {
  id: 'created' | 'confirmed' | 'completed';
  count: number;
  conversionFromPrevious: number;
  conversionFromStart: number;
};

export type TAnalyticsStatusItem = {
  status: BookingStatus;
  count: number;
  share: number;
};

export type TAnalyticsSeriesPoint = {
  key: string;
  bookings: number;
  ongoing: number;
  completed: number;
  cancelled: number;
  noShow: number;
  revenue: number;
};

export type TAnalyticsMasterItem = {
  key: string;
  masterId: string | null;
  masterName: string;
  bookings: number;
  ongoing: number;
  completed: number;
  cancelled: number;
  noShow: number;
  revenue: number;
  averageCheck: number;
  uniqueClients: number;
  repeatClients: number;
  share: number;
  windowsCount: number;
  availableSlots: number;
  utilizationRate: number;
};

export type TAnalyticsServiceItem = {
  serviceName: string;
  bookings: number;
  ongoing: number;
  completed: number;
  cancelled: number;
  noShow: number;
  revenue: number;
  averageCheck: number;
  share: number;
};

export type TAnalyticsClientStats = {
  totalClients: number;
  newClients: number;
  returningClients: number;
  repeatClients: number;
  oneTimeClients: number;
  repeatRate: number;
  averageVisitsPerClient: number;
  averageRevenuePerClient: number;
};

export type TAnalyticsTopClient = {
  clientName: string;
  clientPhone: string;
  visitsCount: number;
  completedCount: number;
  totalSpent: number;
  lastVisitDate: string;
  lastServiceName: string;
};

export type TAnalyticsWeekdayPoint = {
  weekday: number;
  bookings: number;
  completed: number;
  revenue: number;
};

export type TAnalyticsHourPoint = {
  hour: number;
  bookings: number;
  completed: number;
  revenue: number;
};

export type TAnalyticsLoad = {
  windowsCount: number;
  windowMinutes: number;
  availableSlots: number;
  bookedSlots: number;
  utilizationRate: number;
};

export type TAnalytics = {
  role: SalonRole;
  period: TAnalyticsPeriodInfo;
  selectedMasterId: string | null;
  selectedMasterName: string | null;
  masters: TAnalyticsMasterOption[];
  salon: TAnalyticsSalon;
  summary: TAnalyticsSummary;
  funnel: TAnalyticsFunnelStep[];
  statuses: TAnalyticsStatusItem[];
  series: TAnalyticsSeriesPoint[];
  byMaster: TAnalyticsMasterItem[];
  byService: TAnalyticsServiceItem[];
  clients: TAnalyticsClientStats;
  topClients: TAnalyticsTopClient[];
  weekdays: TAnalyticsWeekdayPoint[];
  hours: TAnalyticsHourPoint[];
  load: TAnalyticsLoad;
};
