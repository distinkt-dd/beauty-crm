import type { TAnalyticsMasterOption } from '../../common/types/analytics.js';
import { BookingStatus, SalonRole } from '../../generated/prisma/client.js';
import {
  buildAnalytics,
  getAnalyticsRepositoryDateRange,
  type TAnalyticsBuildInput,
} from './analytics.builder.js';
import type {
  TAnalyticsBookingRow,
  TAnalyticsFirstVisitRow,
  TAnalyticsWindowRow,
} from './repositories/analytics.repository.js';

const TODAY = new Date('2026-12-18T07:00:00Z');

const MASTERS: TAnalyticsMasterOption[] = [
  { id: 'm1', name: 'Анна' },
  { id: 'm2', name: 'Борис' },
];

function booking(
  overrides: Partial<TAnalyticsBookingRow> &
    Pick<TAnalyticsBookingRow, 'id' | 'clientPhone' | 'date'>,
): TAnalyticsBookingRow {
  return {
    clientName: 'Клиент',
    serviceName: 'Маникюр',
    servicePrice: 3000,
    serviceDurationMinutes: 30,
    masterId: 'm1',
    masterName: 'Анна',
    startTime: '10:00',
    status: BookingStatus.CREATED,
    ...overrides,
  };
}

const BOOKINGS: TAnalyticsBookingRow[] = [
  booking({
    id: 'b1',
    clientPhone: '+79990000001',
    clientName: 'Алиса',
    date: '2026-12-01',
    startTime: '10:00',
    status: BookingStatus.COMPLETED,
    servicePrice: 3000,
    serviceDurationMinutes: 30,
  }),
  booking({
    id: 'b2',
    clientPhone: '+79990000001',
    clientName: 'Алиса',
    date: '2026-12-10',
    startTime: '11:30',
    status: BookingStatus.COMPLETED,
    servicePrice: 3500,
  }),
  booking({
    id: 'b3',
    clientPhone: '+79990000002',
    clientName: 'Мария',
    date: '2026-12-18',
    startTime: '12:00',
    status: BookingStatus.CONFIRMED,
    serviceName: 'Педикюр',
    servicePrice: 4000,
  }),
  booking({
    id: 'b4',
    clientPhone: '+79990000003',
    clientName: 'Ольга',
    date: '2026-12-15',
    startTime: '10:00',
    status: BookingStatus.CANCELLED,
  }),
  booking({
    id: 'b5',
    clientPhone: '+79990000004',
    clientName: 'Ирина',
    masterId: 'm2',
    masterName: 'Борис',
    date: '2026-12-05',
    startTime: '09:00',
    status: BookingStatus.COMPLETED,
    serviceName: 'Стрижка',
    servicePrice: 5000,
  }),
  booking({
    id: 'b6',
    clientPhone: '+79990000005',
    clientName: 'Елена',
    masterId: 'm2',
    masterName: 'Борис',
    date: '2026-12-06',
    startTime: '09:00',
    status: BookingStatus.NO_SHOW,
    serviceName: 'Стрижка',
    servicePrice: 5000,
  }),
  booking({
    id: 'b7',
    clientPhone: '+79990000002',
    clientName: 'Мария',
    masterId: 'm2',
    masterName: 'Борис',
    date: '2026-11-01',
    startTime: '09:00',
    status: BookingStatus.COMPLETED,
    serviceName: 'Стрижка',
    servicePrice: 4500,
  }),
  booking({
    id: 'b9',
    clientPhone: '+79990000006',
    clientName: 'Нина',
    date: '2026-12-08',
    startTime: '14:00',
    status: BookingStatus.COMPLETED,
    servicePrice: 0,
  }),
];

const WINDOWS: TAnalyticsWindowRow[] = [
  {
    id: 'w1',
    masterId: 'm1',
    date: '2026-12-01',
    startTime: '10:00',
    endTime: '14:00',
  },
  {
    id: 'w2',
    masterId: 'm1',
    date: '2026-12-10',
    startTime: '10:00',
    endTime: '12:00',
  },
  {
    id: 'w3',
    masterId: 'm2',
    date: '2026-12-05',
    startTime: '09:00',
    endTime: '13:00',
  },
  {
    id: 'w4',
    masterId: 'm2',
    date: '2026-11-01',
    startTime: '09:00',
    endTime: '11:00',
  },
];

const FIRST_VISITS: TAnalyticsFirstVisitRow[] = [
  { clientPhone: '+79990000001', firstVisitDate: '2026-12-01' },
  { clientPhone: '+79990000002', firstVisitDate: '2026-11-01' },
  { clientPhone: '+79990000004', firstVisitDate: '2026-12-05' },
  { clientPhone: '+79990000006', firstVisitDate: '2026-12-08' },
];

function createInput(
  overrides: Partial<TAnalyticsBuildInput> = {},
): TAnalyticsBuildInput {
  return {
    role: SalonRole.OWNER,
    today: TODAY,
    period: '30d',
    membership: { id: 'owner', name: 'Владелец' },
    salon: {
      id: 'salon-1',
      name: 'Студия',
      bookingStepMinutes: 30,
      servicesCount: 3,
    },
    masters: MASTERS,
    selectedMasterId: null,
    selectedMasterName: null,
    bookings: BOOKINGS,
    windows: WINDOWS,
    firstVisits: FIRST_VISITS,
    ...overrides,
  };
}

describe('buildAnalytics', () => {
  it('считает показатели салона за 30 дней по эталонным данным', () => {
    const analytics = buildAnalytics(createInput());

    expect(analytics.role).toBe(SalonRole.OWNER);
    expect(analytics.period).toEqual({
      key: '30d',
      from: '2026-11-19',
      to: '2026-12-18',
      granularity: 'day',
    });
    expect(analytics.selectedMasterId).toBeNull();
    expect(analytics.masters).toEqual(MASTERS);
    expect(analytics.salon).toEqual({
      id: 'salon-1',
      name: 'Студия',
      mastersCount: 2,
      servicesCount: 3,
      bookingStepMinutes: 30,
    });

    expect(analytics.summary).toEqual({
      totalBookings: 7,
      ongoingBookings: 1,
      completedBookings: 4,
      pricedCompletedBookings: 3,
      cancelledBookings: 1,
      noShowBookings: 1,
      revenue: 11500,
      averageCheck: 3833,
      completionRate: 57.1,
      cancellationRate: 28.6,
      noShowRate: 14.3,
    });

    expect(analytics.funnel).toEqual([
      {
        id: 'created',
        count: 7,
        conversionFromPrevious: 100,
        conversionFromStart: 100,
      },
      {
        id: 'confirmed',
        count: 5,
        conversionFromPrevious: 71.4,
        conversionFromStart: 71.4,
      },
      {
        id: 'completed',
        count: 4,
        conversionFromPrevious: 80,
        conversionFromStart: 57.1,
      },
    ]);

    expect(analytics.statuses).toEqual([
      { status: BookingStatus.CREATED, count: 0, share: 0 },
      { status: BookingStatus.CONFIRMED, count: 1, share: 14.3 },
      { status: BookingStatus.COMPLETED, count: 4, share: 57.1 },
      { status: BookingStatus.CANCELLED, count: 1, share: 14.3 },
      { status: BookingStatus.NO_SHOW, count: 1, share: 14.3 },
    ]);
  });

  it('строит дневной ряд за период и учитывает выручку только завершённых записей', () => {
    const analytics = buildAnalytics(createInput());

    expect(analytics.series).toHaveLength(30);
    expect(analytics.series[0]).toEqual({
      key: '2026-11-19',
      bookings: 0,
      ongoing: 0,
      completed: 0,
      cancelled: 0,
      noShow: 0,
      revenue: 0,
    });
    expect(
      analytics.series.find(point => point.key === '2026-12-01'),
    ).toEqual({
      key: '2026-12-01',
      bookings: 1,
      ongoing: 0,
      completed: 1,
      cancelled: 0,
      noShow: 0,
      revenue: 3000,
    });
    expect(
      analytics.series.find(point => point.key === '2026-12-08'),
    ).toEqual({
      key: '2026-12-08',
      bookings: 1,
      ongoing: 0,
      completed: 1,
      cancelled: 0,
      noShow: 0,
      revenue: 0,
    });
    expect(
      analytics.series.find(point => point.key === '2026-12-18'),
    ).toEqual({
      key: '2026-12-18',
      bookings: 1,
      ongoing: 1,
      completed: 0,
      cancelled: 0,
      noShow: 0,
      revenue: 0,
    });
  });

  it('агрегирует клиентов, повторные визиты и топ клиентов', () => {
    const analytics = buildAnalytics(createInput());

    expect(analytics.clients).toEqual({
      totalClients: 4,
      newClients: 3,
      returningClients: 1,
      repeatClients: 1,
      oneTimeClients: 3,
      repeatRate: 25,
      averageVisitsPerClient: 1.25,
      averageRevenuePerClient: 2875,
    });
    expect(analytics.topClients).toEqual([
      {
        clientName: 'Алиса',
        clientPhone: '+79990000001',
        visitsCount: 2,
        completedCount: 2,
        totalSpent: 6500,
        lastVisitDate: '2026-12-10',
        lastServiceName: 'Маникюр',
      },
      {
        clientName: 'Ирина',
        clientPhone: '+79990000004',
        visitsCount: 1,
        completedCount: 1,
        totalSpent: 5000,
        lastVisitDate: '2026-12-05',
        lastServiceName: 'Стрижка',
      },
      {
        clientName: 'Мария',
        clientPhone: '+79990000002',
        visitsCount: 1,
        completedCount: 0,
        totalSpent: 0,
        lastVisitDate: '2026-12-18',
        lastServiceName: 'Педикюр',
      },
      {
        clientName: 'Нина',
        clientPhone: '+79990000006',
        visitsCount: 1,
        completedCount: 1,
        totalSpent: 0,
        lastVisitDate: '2026-12-08',
        lastServiceName: 'Маникюр',
      },
    ]);
  });

  it('формирует разбивку по мастерам с загрузкой окон', () => {
    const analytics = buildAnalytics(createInput());

    expect(analytics.byMaster).toEqual([
      {
        key: 'm1',
        masterId: 'm1',
        masterName: 'Анна',
        bookings: 5,
        ongoing: 1,
        completed: 3,
        cancelled: 1,
        noShow: 0,
        revenue: 6500,
        averageCheck: 3250,
        uniqueClients: 3,
        repeatClients: 1,
        share: 71.4,
        windowsCount: 2,
        availableSlots: 12,
        utilizationRate: 33.3,
      },
      {
        key: 'm2',
        masterId: 'm2',
        masterName: 'Борис',
        bookings: 2,
        ongoing: 0,
        completed: 1,
        cancelled: 0,
        noShow: 1,
        revenue: 5000,
        averageCheck: 5000,
        uniqueClients: 1,
        repeatClients: 0,
        share: 28.6,
        windowsCount: 1,
        availableSlots: 8,
        utilizationRate: 12.5,
      },
    ]);
  });

  it('формирует разбивку по услугам, дням недели, часам и общую загрузку', () => {
    const analytics = buildAnalytics(createInput());

    expect(analytics.byService).toEqual([
      {
        serviceName: 'Маникюр',
        bookings: 4,
        ongoing: 0,
        completed: 3,
        cancelled: 1,
        noShow: 0,
        revenue: 6500,
        averageCheck: 3250,
        share: 57.1,
      },
      {
        serviceName: 'Стрижка',
        bookings: 2,
        ongoing: 0,
        completed: 1,
        cancelled: 0,
        noShow: 1,
        revenue: 5000,
        averageCheck: 5000,
        share: 28.6,
      },
      {
        serviceName: 'Педикюр',
        bookings: 1,
        ongoing: 1,
        completed: 0,
        cancelled: 0,
        noShow: 0,
        revenue: 0,
        averageCheck: 0,
        share: 14.3,
      },
    ]);

    expect(analytics.weekdays).toEqual([
      { weekday: 0, bookings: 0, completed: 0, revenue: 0 },
      { weekday: 1, bookings: 3, completed: 2, revenue: 3000 },
      { weekday: 2, bookings: 0, completed: 0, revenue: 0 },
      { weekday: 3, bookings: 1, completed: 1, revenue: 3500 },
      { weekday: 4, bookings: 1, completed: 0, revenue: 0 },
      { weekday: 5, bookings: 1, completed: 1, revenue: 5000 },
      { weekday: 6, bookings: 1, completed: 0, revenue: 0 },
    ]);
    expect(analytics.hours).toEqual([
      { hour: 9, bookings: 2, completed: 1, revenue: 5000 },
      { hour: 10, bookings: 2, completed: 1, revenue: 3000 },
      { hour: 11, bookings: 1, completed: 1, revenue: 3500 },
      { hour: 12, bookings: 1, completed: 0, revenue: 0 },
      { hour: 14, bookings: 1, completed: 1, revenue: 0 },
    ]);
    expect(analytics.load).toEqual({
      windowsCount: 3,
      windowMinutes: 600,
      availableSlots: 20,
      bookedSlots: 5,
      utilizationRate: 25,
    });
  });

  it('counts booked load using the snapshotted duration and the salon day', () => {
    const analytics = buildAnalytics(createInput({
      bookings: BOOKINGS.map((row, i) => i === 0 ? { ...row, serviceDurationMinutes: 90 } : row),
    }));
    expect(analytics.load.bookedSlots).toBe(7);
    expect(analytics.load.utilizationRate).toBe(35);
    const instant = new Date('2026-12-18T20:00:00Z');
    expect(getAnalyticsRepositoryDateRange('7d', instant, 'Asia/Yekaterinburg')).toEqual({
      from: '2026-12-13',
      to: '2026-12-19',
    });
  });

  it('ограничивает данные выбранным мастером для владельца', () => {
    const analytics = buildAnalytics(
      createInput({
        selectedMasterId: 'm2',
        selectedMasterName: 'Борис',
        bookings: BOOKINGS.filter(item => item.masterId === 'm2'),
        windows: WINDOWS.filter(item => item.masterId === 'm2'),
        firstVisits: [
          { clientPhone: '+79990000002', firstVisitDate: '2026-11-01' },
          { clientPhone: '+79990000004', firstVisitDate: '2026-12-05' },
        ],
      }),
    );

    expect(analytics.selectedMasterId).toBe('m2');
    expect(analytics.selectedMasterName).toBe('Борис');
    expect(analytics.masters).toEqual(MASTERS);
    expect(analytics.summary.totalBookings).toBe(2);
    expect(analytics.byMaster).toHaveLength(1);
    expect(analytics.byMaster[0]).toMatchObject({
      masterId: 'm2',
      masterName: 'Борис',
      bookings: 2,
      revenue: 5000,
    });
  });

  it('для мастера возвращает только его показатели', () => {
    const analytics = buildAnalytics(
      createInput({
        role: SalonRole.MASTER,
        membership: { id: 'm2', name: 'Борис' },
        selectedMasterId: 'm2',
        selectedMasterName: 'Борис',
        bookings: BOOKINGS.filter(item => item.masterId === 'm2'),
        windows: WINDOWS.filter(item => item.masterId === 'm2'),
        firstVisits: [
          { clientPhone: '+79990000002', firstVisitDate: '2026-11-01' },
          { clientPhone: '+79990000004', firstVisitDate: '2026-12-05' },
        ],
      }),
    );

    expect(analytics.role).toBe(SalonRole.MASTER);
    expect(analytics.masters).toEqual([]);
    expect(analytics.selectedMasterId).toBe('m2');
    expect(analytics.byMaster).toHaveLength(1);
    expect(analytics.byMaster[0].masterName).toBe('Борис');
    expect(analytics.summary).toMatchObject({
      totalBookings: 2,
      completedBookings: 1,
      revenue: 5000,
    });
  });

  it('за всё время включает будущие записи и строит месячный ряд', () => {
    const futureBooking = booking({
      id: 'b8',
      clientPhone: '+79990000007',
      clientName: 'Вера',
      date: '2026-12-25',
      startTime: '15:00',
      status: BookingStatus.CREATED,
      servicePrice: 2000,
    });
    const analytics = buildAnalytics(
      createInput({
        period: 'all',
        bookings: [...BOOKINGS, futureBooking],
        firstVisits: [
          ...FIRST_VISITS,
          { clientPhone: '+79990000007', firstVisitDate: '2026-12-25' },
        ],
      }),
    );

    expect(analytics.period).toEqual({
      key: 'all',
      from: '2026-11-01',
      to: '2026-12-25',
      granularity: 'month',
    });
    expect(analytics.series.map(point => point.key)).toEqual([
      '2026-11',
      '2026-12',
    ]);
    expect(analytics.summary.totalBookings).toBe(9);
    expect(analytics.clients.totalClients).toBe(5);
    expect(analytics.clients.newClients).toBe(5);
    expect(analytics.clients.returningClients).toBe(0);
    expect(analytics.series[1]).toMatchObject({
      bookings: 8,
      ongoing: 2,
      completed: 4,
      cancelled: 1,
      noShow: 1,
      revenue: 11500,
    });
  });

  it('возвращает нулевые показатели и полные нулевые ряды без данных', () => {
    const analytics = buildAnalytics(
      createInput({
        bookings: [],
        windows: [],
        firstVisits: [],
      }),
    );

    expect(analytics.summary).toEqual({
      totalBookings: 0,
      ongoingBookings: 0,
      completedBookings: 0,
      pricedCompletedBookings: 0,
      cancelledBookings: 0,
      noShowBookings: 0,
      revenue: 0,
      averageCheck: 0,
      completionRate: 0,
      cancellationRate: 0,
      noShowRate: 0,
    });
    expect(analytics.series).toHaveLength(30);
    expect(analytics.statuses.every(item => item.count === 0)).toBe(true);
    expect(analytics.byMaster).toHaveLength(2);
    expect(analytics.byService).toEqual([]);
    expect(analytics.weekdays).toHaveLength(7);
    expect(analytics.hours).toEqual([]);
    expect(analytics.clients).toEqual({
      totalClients: 0,
      newClients: 0,
      returningClients: 0,
      repeatClients: 0,
      oneTimeClients: 0,
      repeatRate: 0,
      averageVisitsPerClient: 0,
      averageRevenuePerClient: 0,
    });
    expect(analytics.load).toEqual({
      windowsCount: 0,
      windowMinutes: 0,
      availableSlots: 0,
      bookedSlots: 0,
      utilizationRate: 0,
    });
  });

  it('строит месячный ряд за год', () => {
    const analytics = buildAnalytics(createInput({ period: '365d' }));

    expect(analytics.period).toEqual({
      key: '365d',
      from: '2025-12-19',
      to: '2026-12-18',
      granularity: 'month',
    });
    expect(analytics.series.map(point => point.key)).toEqual([
      '2025-12',
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
  });
});
