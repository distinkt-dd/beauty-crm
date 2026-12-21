import type {
  TAnalytics,
  TAnalyticsClientStats,
  TAnalyticsFunnelStep,
  TAnalyticsHourPoint,
  TAnalyticsLoad,
  TAnalyticsMasterItem,
  TAnalyticsMasterOption,
  TAnalyticsPeriod,
  TAnalyticsPeriodInfo,
  TAnalyticsSeriesPoint,
  TAnalyticsServiceItem,
  TAnalyticsStatusItem,
  TAnalyticsSummary,
  TAnalyticsTopClient,
  TAnalyticsWeekdayPoint,
} from '../../common/types/analytics.js';
import {
  BookingStatus,
  SalonRole,
} from '../../generated/prisma/client.js';
import type {
  TAnalyticsBookingRow,
  TAnalyticsFirstVisitRow,
  TAnalyticsWindowRow,
} from './repositories/analytics.repository.js';

import { getSalonDateTime } from '../bookings/booking-time.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const STATUS_ORDER: readonly BookingStatus[] = [
  BookingStatus.CREATED,
  BookingStatus.CONFIRMED,
  BookingStatus.COMPLETED,
  BookingStatus.CANCELLED,
  BookingStatus.NO_SHOW,
];
const PRESET_DAYS: Record<Exclude<TAnalyticsPeriod, 'all'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '365d': 365,
};
const TOP_CLIENTS_LIMIT = 5;

export type TAnalyticsMembershipInput = {
  id: string;
  name: string;
};

export type TAnalyticsSalonInput = {
  id: string;
  name: string;
  bookingStepMinutes: number;
  timezone?: string;
  servicesCount: number;
};

export type TAnalyticsBuildInput = {
  role: SalonRole;
  today: Date;
  period: TAnalyticsPeriod;
  membership: TAnalyticsMembershipInput;
  salon: TAnalyticsSalonInput;
  masters: TAnalyticsMasterOption[];
  selectedMasterId: string | null;
  selectedMasterName: string | null;
  bookings: TAnalyticsBookingRow[];
  windows: TAnalyticsWindowRow[];
  firstVisits: TAnalyticsFirstVisitRow[];
};

type TPeriodRange = TAnalyticsPeriodInfo;

type TCounts = {
  bookings: number;
  ongoing: number;
  completed: number;
  pricedCompleted: number;
  cancelled: number;
  noShow: number;
  revenue: number;
};

type TClientAccumulator = {
  clientName: string;
  clientPhone: string;
  visitsCount: number;
  completedCount: number;
  totalSpent: number;
  lastVisitDate: string;
  lastVisitTime: string;
  lastServiceName: string;
};

type TWindowStats = {
  windowsCount: number;
  windowMinutes: number;
  availableSlots: number;
};

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function toUtcDateString(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function parseDateString(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function percent(part: number, total: number): number {
  return total > 0 ? round1((part / total) * 100) : 0;
}

function isVisitStatus(status: BookingStatus): boolean {
  return (
    status !== BookingStatus.CANCELLED && status !== BookingStatus.NO_SHOW
  );
}

function isOngoingStatus(status: BookingStatus): boolean {
  return (
    status === BookingStatus.CREATED || status === BookingStatus.CONFIRMED
  );
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function getWeekdayIndex(date: string): number {
  const day = parseDateString(date).getUTCDay();
  return (day + 6) % 7;
}

function getHour(value: string): number {
  return Number(value.slice(0, 2));
}

function getPresetRange(
  period: Exclude<TAnalyticsPeriod, 'all'>,
  today: Date,
  timezone?: string,
): TPeriodRange {
  const end = parseDateString(getSalonDateTime(today, timezone).date);
  const from = addUtcDays(end, -(PRESET_DAYS[period] - 1));
  return {
    key: period,
    from: toUtcDateString(from),
    to: toUtcDateString(end),
    granularity: period === '365d' ? 'month' : 'day',
  };
}

export function getAnalyticsRepositoryDateRange(
  period: TAnalyticsPeriod,
  today: Date,
  timezone?: string,
): { from?: string; to?: string } {
  if (period === 'all') {
    return {};
  }
  const range = getPresetRange(period, today, timezone);
  return { from: range.from, to: range.to };
}

function resolvePeriodRange(
  period: TAnalyticsPeriod,
  today: Date,
  bookings: TAnalyticsBookingRow[],
  windows: TAnalyticsWindowRow[],
  timezone?: string,
): TPeriodRange {
  if (period !== 'all') {
    return getPresetRange(period, today, timezone);
  }

  const todayKey = getSalonDateTime(today, timezone).date;
  const dates = [
    todayKey,
    ...bookings.map(booking => booking.date),
    ...windows.map(window => window.date),
  ].sort();

  return {
    key: 'all',
    from: dates[0],
    to: dates[dates.length - 1],
    granularity: 'month',
  };
}

function inRange(date: string, range: TPeriodRange): boolean {
  return date >= range.from && date <= range.to;
}

function createCounts(): TCounts {
  return {
    bookings: 0,
    ongoing: 0,
    completed: 0,
    pricedCompleted: 0,
    cancelled: 0,
    noShow: 0,
    revenue: 0,
  };
}

function accumulateCounts(counts: TCounts, booking: TAnalyticsBookingRow): void {
  counts.bookings += 1;

  if (isOngoingStatus(booking.status)) {
    counts.ongoing += 1;
  }
  if (booking.status === BookingStatus.COMPLETED) {
    counts.completed += 1;
    counts.revenue += booking.servicePrice;
    if (booking.servicePrice > 0) {
      counts.pricedCompleted += 1;
    }
  }
  if (booking.status === BookingStatus.CANCELLED) {
    counts.cancelled += 1;
  }
  if (booking.status === BookingStatus.NO_SHOW) {
    counts.noShow += 1;
  }
}

function getAverageCheck(counts: TCounts): number {
  return counts.pricedCompleted > 0
    ? Math.round(counts.revenue / counts.pricedCompleted)
    : 0;
}

function buildSummary(bookings: TAnalyticsBookingRow[]): TAnalyticsSummary {
  const counts = createCounts();
  for (const booking of bookings) {
    accumulateCounts(counts, booking);
  }

  return {
    totalBookings: counts.bookings,
    ongoingBookings: counts.ongoing,
    completedBookings: counts.completed,
    pricedCompletedBookings: counts.pricedCompleted,
    cancelledBookings: counts.cancelled,
    noShowBookings: counts.noShow,
    revenue: counts.revenue,
    averageCheck: getAverageCheck(counts),
    completionRate: percent(counts.completed, counts.bookings),
    cancellationRate: percent(
      counts.cancelled + counts.noShow,
      counts.bookings,
    ),
    noShowRate: percent(counts.noShow, counts.bookings),
  };
}

function buildFunnel(bookings: TAnalyticsBookingRow[]): TAnalyticsFunnelStep[] {
  const total = bookings.length;
  const confirmed = bookings.filter(
    booking =>
      booking.status === BookingStatus.CONFIRMED ||
      booking.status === BookingStatus.COMPLETED,
  ).length;
  const completed = bookings.filter(
    booking => booking.status === BookingStatus.COMPLETED,
  ).length;

  return [
    {
      id: 'created',
      count: total,
      conversionFromPrevious: total > 0 ? 100 : 0,
      conversionFromStart: total > 0 ? 100 : 0,
    },
    {
      id: 'confirmed',
      count: confirmed,
      conversionFromPrevious: percent(confirmed, total),
      conversionFromStart: percent(confirmed, total),
    },
    {
      id: 'completed',
      count: completed,
      conversionFromPrevious: percent(completed, confirmed),
      conversionFromStart: percent(completed, total),
    },
  ];
}

function buildStatuses(bookings: TAnalyticsBookingRow[]): TAnalyticsStatusItem[] {
  const counts: Record<BookingStatus, number> = {
    CREATED: 0,
    CONFIRMED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    NO_SHOW: 0,
  };

  for (const booking of bookings) {
    counts[booking.status] += 1;
  }

  return STATUS_ORDER.map(status => ({
    status,
    count: counts[status],
    share: percent(counts[status], bookings.length),
  }));
}

function createSeriesPoint(key: string): TAnalyticsSeriesPoint {
  return {
    key,
    bookings: 0,
    ongoing: 0,
    completed: 0,
    cancelled: 0,
    noShow: 0,
    revenue: 0,
  };
}

function getSeriesKeys(range: TPeriodRange): string[] {
  const keys: string[] = [];

  if (range.granularity === 'day') {
    let current = parseDateString(range.from);
    const end = parseDateString(range.to);
    while (current.getTime() <= end.getTime()) {
      keys.push(toUtcDateString(current));
      current = addUtcDays(current, 1);
    }
    return keys;
  }

  const [startYear, startMonth] = range.from.slice(0, 7).split('-').map(Number);
  const [endYear, endMonth] = range.to.slice(0, 7).split('-').map(Number);
  let current = new Date(Date.UTC(startYear, startMonth - 1, 1));
  const end = new Date(Date.UTC(endYear, endMonth - 1, 1));
  while (current.getTime() <= end.getTime()) {
    keys.push(
      `${current.getUTCFullYear()}-${pad2(current.getUTCMonth() + 1)}`,
    );
    current = new Date(
      Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 1),
    );
  }
  return keys;
}

function buildSeries(
  range: TPeriodRange,
  bookings: TAnalyticsBookingRow[],
): TAnalyticsSeriesPoint[] {
  const pointsByKey = new Map<string, TAnalyticsSeriesPoint>();
  for (const key of getSeriesKeys(range)) {
    pointsByKey.set(key, createSeriesPoint(key));
  }

  for (const booking of bookings) {
    const key =
      range.granularity === 'day' ? booking.date : booking.date.slice(0, 7);
    const point = pointsByKey.get(key);
    if (!point) {
      continue;
    }

    point.bookings += 1;
    if (isOngoingStatus(booking.status)) {
      point.ongoing += 1;
    }
    if (booking.status === BookingStatus.COMPLETED) {
      point.completed += 1;
      point.revenue += booking.servicePrice;
    }
    if (booking.status === BookingStatus.CANCELLED) {
      point.cancelled += 1;
    }
    if (booking.status === BookingStatus.NO_SHOW) {
      point.noShow += 1;
    }
  }

  return [...pointsByKey.values()];
}

function aggregateClients(
  bookings: TAnalyticsBookingRow[],
): Map<string, TClientAccumulator> {
  const clients = new Map<string, TClientAccumulator>();

  for (const booking of bookings) {
    if (!isVisitStatus(booking.status)) {
      continue;
    }

    const phone = booking.clientPhone.trim();
    const existing = clients.get(phone);
    if (!existing) {
      clients.set(phone, {
        clientName: booking.clientName,
        clientPhone: phone,
        visitsCount: 1,
        completedCount:
          booking.status === BookingStatus.COMPLETED ? 1 : 0,
        totalSpent:
          booking.status === BookingStatus.COMPLETED
            ? booking.servicePrice
            : 0,
        lastVisitDate: booking.date,
        lastVisitTime: booking.startTime,
        lastServiceName: booking.serviceName,
      });
      continue;
    }

    existing.visitsCount += 1;
    if (booking.status === BookingStatus.COMPLETED) {
      existing.completedCount += 1;
      existing.totalSpent += booking.servicePrice;
    }

    const isLater =
      booking.date > existing.lastVisitDate ||
      (booking.date === existing.lastVisitDate &&
        booking.startTime >= existing.lastVisitTime);
    if (isLater) {
      existing.clientName = booking.clientName;
      existing.lastVisitDate = booking.date;
      existing.lastVisitTime = booking.startTime;
      existing.lastServiceName = booking.serviceName;
    }
  }

  return clients;
}

function getFirstVisitDateMap(
  firstVisits: TAnalyticsFirstVisitRow[],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of firstVisits) {
    const phone = row.clientPhone.trim();
    const existing = map.get(phone);
    if (!existing || row.firstVisitDate < existing) {
      map.set(phone, row.firstVisitDate);
    }
  }
  return map;
}

function buildClientStats(
  clients: Map<string, TClientAccumulator>,
  firstVisitDates: Map<string, string>,
  range: TPeriodRange,
  revenue: number,
): TAnalyticsClientStats {
  const totalClients = clients.size;
  let newClients = 0;
  let repeatClients = 0;
  let visitsCount = 0;

  for (const [phone, client] of clients) {
    visitsCount += client.visitsCount;
    if (client.visitsCount >= 2) {
      repeatClients += 1;
    }
    const firstVisitDate = firstVisitDates.get(phone);
    if (
      !firstVisitDate ||
      (firstVisitDate >= range.from && firstVisitDate <= range.to)
    ) {
      newClients += 1;
    }
  }

  return {
    totalClients,
    newClients,
    returningClients: totalClients - newClients,
    repeatClients,
    oneTimeClients: totalClients - repeatClients,
    repeatRate: percent(repeatClients, totalClients),
    averageVisitsPerClient:
      totalClients > 0 ? round2(visitsCount / totalClients) : 0,
    averageRevenuePerClient:
      totalClients > 0 ? Math.round(revenue / totalClients) : 0,
  };
}

function buildTopClients(
  clients: Map<string, TClientAccumulator>,
): TAnalyticsTopClient[] {
  return [...clients.values()]
    .sort((a, b) => {
      if (a.visitsCount !== b.visitsCount) {
        return b.visitsCount - a.visitsCount;
      }
      if (a.totalSpent !== b.totalSpent) {
        return b.totalSpent - a.totalSpent;
      }
      if (a.lastVisitDate !== b.lastVisitDate) {
        return b.lastVisitDate.localeCompare(a.lastVisitDate);
      }
      return a.clientName.localeCompare(b.clientName, 'ru');
    })
    .slice(0, TOP_CLIENTS_LIMIT)
    .map(client => ({
      clientName: client.clientName,
      clientPhone: client.clientPhone,
      visitsCount: client.visitsCount,
      completedCount: client.completedCount,
      totalSpent: client.totalSpent,
      lastVisitDate: client.lastVisitDate,
      lastServiceName: client.lastServiceName,
    }));
}

function aggregateWindowStats(
  windows: TAnalyticsWindowRow[],
  stepMinutes: number,
): { total: TWindowStats; byMaster: Map<string, TWindowStats> } {
  const total: TWindowStats = {
    windowsCount: 0,
    windowMinutes: 0,
    availableSlots: 0,
  };
  const byMaster = new Map<string, TWindowStats>();
  const safeStep = stepMinutes > 0 ? stepMinutes : 30;

  for (const window of windows) {
    const duration = Math.max(
      0,
      timeToMinutes(window.endTime) - timeToMinutes(window.startTime),
    );
    const slots = Math.floor(duration / safeStep);

    total.windowsCount += 1;
    total.windowMinutes += duration;
    total.availableSlots += slots;

    const existing = byMaster.get(window.masterId);
    if (existing) {
      existing.windowsCount += 1;
      existing.windowMinutes += duration;
      existing.availableSlots += slots;
    } else {
      byMaster.set(window.masterId, {
        windowsCount: 1,
        windowMinutes: duration,
        availableSlots: slots,
      });
    }
  }

  return { total, byMaster };
}

function countBookedSlots(bookings: TAnalyticsBookingRow[], stepMinutes: number): number {
  const step = stepMinutes > 0 ? stepMinutes : 30;
  // A visit uses as many step-sized blocks as its snapshotted duration requires.
  return bookings.reduce((total, booking) =>
    total + (isVisitStatus(booking.status) ? Math.ceil(booking.serviceDurationMinutes / step) : 0),
  0);
}

function buildLoad(
  windowsStats: TWindowStats,
  bookedSlots: number,
): TAnalyticsLoad {
  return {
    windowsCount: windowsStats.windowsCount,
    windowMinutes: windowsStats.windowMinutes,
    availableSlots: windowsStats.availableSlots,
    bookedSlots,
    utilizationRate: percent(bookedSlots, windowsStats.availableSlots),
  };
}

function buildByMaster(
  input: TAnalyticsBuildInput,
  periodBookings: TAnalyticsBookingRow[],
  windowsByMaster: Map<string, TWindowStats>,
  totalBookings: number,
): TAnalyticsMasterItem[] {
  const isOwner = input.role === SalonRole.OWNER;
  const masterMap = new Map<string, TAnalyticsMasterOption>();

  if (isOwner) {
    if (input.selectedMasterId) {
      const selectedName =
        input.masters.find(master => master.id === input.selectedMasterId)
          ?.name ??
        input.selectedMasterName ??
        input.membership.name;
      masterMap.set(input.selectedMasterId, {
        id: input.selectedMasterId,
        name: selectedName,
      });
    } else {
      for (const master of input.masters) {
        masterMap.set(master.id, master);
      }
      for (const booking of periodBookings) {
        if (booking.masterId && masterMap.has(booking.masterId)) {
          continue;
        }
        const key = booking.masterId ?? `deleted:${booking.masterName}`;
        if (!masterMap.has(key)) {
          masterMap.set(key, {
            id: booking.masterId ?? key,
            name: booking.masterName,
          });
        }
      }
    }
  } else {
    masterMap.set(input.membership.id, {
      id: input.membership.id,
      name: input.membership.name,
    });
  }

  const bookingsByMaster = new Map<string, TAnalyticsBookingRow[]>();
  for (const key of masterMap.keys()) {
    bookingsByMaster.set(key, []);
  }
  for (const booking of periodBookings) {
    let key: string;
    if (booking.masterId && masterMap.has(booking.masterId)) {
      key = booking.masterId;
    } else {
      key = booking.masterId ?? `deleted:${booking.masterName}`;
      if (!masterMap.has(key)) {
        // Запись удалённого мастера, не попавшая в список при выбранном мастере.
        continue;
      }
    }
    bookingsByMaster.get(key)?.push(booking);
  }

  const rows = [...masterMap.entries()].map(([key, master]) => {
    const bookings = bookingsByMaster.get(key) ?? [];
    const counts = createCounts();
    for (const booking of bookings) {
      accumulateCounts(counts, booking);
    }

    const clients = aggregateClients(bookings);
    let repeatClients = 0;
    for (const client of clients.values()) {
      if (client.visitsCount >= 2) {
        repeatClients += 1;
      }
    }

    const windowStats = windowsByMaster.get(master.id) ?? {
      windowsCount: 0,
      windowMinutes: 0,
      availableSlots: 0,
    };
    const bookedSlots = countBookedSlots(bookings, input.salon.bookingStepMinutes);

    return {
      key: master.id,
      masterId: key.startsWith('deleted:') ? null : master.id,
      masterName: master.name,
      bookings: counts.bookings,
      ongoing: counts.ongoing,
      completed: counts.completed,
      cancelled: counts.cancelled,
      noShow: counts.noShow,
      revenue: counts.revenue,
      averageCheck: getAverageCheck(counts),
      uniqueClients: clients.size,
      repeatClients,
      share: percent(counts.bookings, totalBookings),
      windowsCount: windowStats.windowsCount,
      availableSlots: windowStats.availableSlots,
      utilizationRate: percent(bookedSlots, windowStats.availableSlots),
    };
  });

  return rows.sort((a, b) => {
    if (a.revenue !== b.revenue) {
      return b.revenue - a.revenue;
    }
    if (a.bookings !== b.bookings) {
      return b.bookings - a.bookings;
    }
    return a.masterName.localeCompare(b.masterName, 'ru');
  });
}

function buildByService(
  bookings: TAnalyticsBookingRow[],
  totalBookings: number,
): TAnalyticsServiceItem[] {
  const grouped = new Map<
    string,
    { counts: TCounts; serviceName: string }
  >();

  for (const booking of bookings) {
    const key = booking.serviceName.trim();
    const existing = grouped.get(key);
    if (existing) {
      accumulateCounts(existing.counts, booking);
      continue;
    }
    const counts = createCounts();
    accumulateCounts(counts, booking);
    grouped.set(key, { counts, serviceName: booking.serviceName });
  }

  return [...grouped.values()]
    .map(({ counts, serviceName }) => ({
      serviceName,
      bookings: counts.bookings,
      ongoing: counts.ongoing,
      completed: counts.completed,
      cancelled: counts.cancelled,
      noShow: counts.noShow,
      revenue: counts.revenue,
      averageCheck: getAverageCheck(counts),
      share: percent(counts.bookings, totalBookings),
    }))
    .sort((a, b) => {
      if (a.revenue !== b.revenue) {
        return b.revenue - a.revenue;
      }
      if (a.bookings !== b.bookings) {
        return b.bookings - a.bookings;
      }
      return a.serviceName.localeCompare(b.serviceName, 'ru');
    });
}

function buildWeekdays(
  bookings: TAnalyticsBookingRow[],
): TAnalyticsWeekdayPoint[] {
  const points: TAnalyticsWeekdayPoint[] = Array.from(
    { length: 7 },
    (_, weekday) => ({
      weekday,
      bookings: 0,
      completed: 0,
      revenue: 0,
    }),
  );

  for (const booking of bookings) {
    const point = points[getWeekdayIndex(booking.date)];
    point.bookings += 1;
    if (booking.status === BookingStatus.COMPLETED) {
      point.completed += 1;
      point.revenue += booking.servicePrice;
    }
  }

  return points;
}

function buildHours(bookings: TAnalyticsBookingRow[]): TAnalyticsHourPoint[] {
  const points = new Map<number, TAnalyticsHourPoint>();

  for (const booking of bookings) {
    const hour = getHour(booking.startTime);
    const existing = points.get(hour);
    if (existing) {
      existing.bookings += 1;
      if (booking.status === BookingStatus.COMPLETED) {
        existing.completed += 1;
        existing.revenue += booking.servicePrice;
      }
      continue;
    }

    points.set(hour, {
      hour,
      bookings: 1,
      completed: booking.status === BookingStatus.COMPLETED ? 1 : 0,
      revenue:
        booking.status === BookingStatus.COMPLETED
          ? booking.servicePrice
          : 0,
    });
  }

  return [...points.values()].sort((a, b) => a.hour - b.hour);
}

export function buildAnalytics(input: TAnalyticsBuildInput): TAnalytics {
  const range = resolvePeriodRange(
    input.period,
    input.today,
    input.bookings,
    input.windows,
    input.salon.timezone,
  );
  const periodBookings = input.bookings.filter(booking =>
    inRange(booking.date, range),
  );
  const periodWindows = input.windows.filter(window =>
    inRange(window.date, range),
  );

  const summary = buildSummary(periodBookings);
  const clients = aggregateClients(periodBookings);
  const firstVisitDates = getFirstVisitDateMap(input.firstVisits);
  const windowStats = aggregateWindowStats(
    periodWindows,
    input.salon.bookingStepMinutes,
  );
  const bookedSlots = countBookedSlots(periodBookings, input.salon.bookingStepMinutes);
  const masters = input.masters
    .map(master => ({ ...master }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));

  return {
    role: input.role,
    period: range,
    selectedMasterId: input.selectedMasterId,
    selectedMasterName: input.selectedMasterName,
    masters: input.role === SalonRole.OWNER ? masters : [],
    salon: {
      ...input.salon,
      mastersCount: input.masters.length,
    },
    summary,
    funnel: buildFunnel(periodBookings),
    statuses: buildStatuses(periodBookings),
    series: buildSeries(range, periodBookings),
    byMaster: buildByMaster(
      input,
      periodBookings,
      windowStats.byMaster,
      summary.totalBookings,
    ),
    byService: buildByService(periodBookings, summary.totalBookings),
    clients: buildClientStats(
      clients,
      firstVisitDates,
      range,
      summary.revenue,
    ),
    topClients: buildTopClients(clients),
    weekdays: buildWeekdays(periodBookings),
    hours: buildHours(periodBookings),
    load: buildLoad(windowStats.total, bookedSlots),
  };
}
