import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BookingStatus, SalonRole } from '../../generated/prisma/client.js';
import { AnalyticsService } from './analytics.service.js';
import type {
  TAnalyticsBookingRow,
  TAnalyticsMembershipContext,
  TAnalyticsMasterRow,
} from './repositories/analytics.repository.js';
import { AnalyticsRepository } from './repositories/analytics.repository.js';

function createMembership(
  role: SalonRole,
): TAnalyticsMembershipContext {
  return {
    id: role === SalonRole.OWNER ? 'owner-1' : 'master-1',
    salonId: 'salon-1',
    role,
    user: {
      name: role === SalonRole.OWNER ? 'Владелец' : 'Анна',
      email: role === SalonRole.OWNER ? 'owner@example.com' : 'anna@example.com',
    },
    salon: {
      id: 'salon-1',
      name: 'Студия',
      bookingStepMinutes: 30,
      timezone: 'Asia/Yekaterinburg',
    },
  };
}

const MASTER_ROWS: TAnalyticsMasterRow[] = [
  {
    id: 'master-2',
    user: { name: 'Борис', email: 'boris@example.com' },
  },
  {
    id: 'master-1',
    user: { name: 'Анна', email: 'anna@example.com' },
  },
];

const BOOKING_ROW: TAnalyticsBookingRow = {
  id: 'booking-1',
  clientName: 'Алиса',
  clientPhone: '+79990000001',
  serviceName: 'Маникюр',
  servicePrice: 3000,
  serviceDurationMinutes: 30,
  masterId: 'master-1',
  masterName: 'Анна',
  date: '2026-12-18',
  startTime: '10:00',
  status: BookingStatus.COMPLETED,
};

describe('AnalyticsService', () => {
  let service: AnalyticsService;

  const analyticsRepository = {
    findMembershipByUserId: vi.fn(),
    findMasters: vi.fn(),
    findMasterContext: vi.fn(),
    countServices: vi.fn(),
    findBookings: vi.fn(),
    findBookingWindows: vi.fn(),
    findClientFirstVisits: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T05:00:00Z'));

    analyticsRepository.findMasters.mockResolvedValue(MASTER_ROWS);
    analyticsRepository.countServices.mockResolvedValue(4);
    analyticsRepository.findBookings.mockResolvedValue([BOOKING_ROW]);
    analyticsRepository.findBookingWindows.mockResolvedValue([]);
    analyticsRepository.findClientFirstVisits.mockResolvedValue([
      { clientPhone: '+79990000001', firstVisitDate: '2026-12-18' },
    ]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: AnalyticsRepository,
          useValue: analyticsRepository,
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('возвращает аналитику владельца за период по умолчанию', async () => {
    analyticsRepository.findMembershipByUserId.mockResolvedValue(
      createMembership(SalonRole.OWNER),
    );

    const analytics = await service.getAnalytics('owner-user');

    expect(analytics.role).toBe(SalonRole.OWNER);
    expect(analytics.period).toEqual({
      key: '30d',
      from: '2026-11-19',
      to: '2026-12-18',
      granularity: 'day',
    });
    expect(analytics.selectedMasterId).toBeNull();
    expect(analytics.selectedMasterName).toBeNull();
    expect(analytics.masters).toEqual([
      { id: 'master-1', name: 'Анна' },
      { id: 'master-2', name: 'Борис' },
    ]);
    expect(analytics.salon).toEqual({
      id: 'salon-1',
      name: 'Студия',
      mastersCount: 2,
      servicesCount: 4,
      bookingStepMinutes: 30,
      timezone: 'Asia/Yekaterinburg',
    });
    expect(analyticsRepository.findBookings).toHaveBeenCalledWith(
      'salon-1',
      { masterId: undefined, from: '2026-11-19', to: '2026-12-18' },
    );
    expect(analyticsRepository.findBookingWindows).toHaveBeenCalledWith(
      'salon-1',
      { masterId: undefined, from: '2026-11-19', to: '2026-12-18' },
    );
    expect(analyticsRepository.findClientFirstVisits).toHaveBeenCalledWith(
      'salon-1',
      undefined,
    );
    expect(analyticsRepository.findMasterContext).not.toHaveBeenCalled();
  });

  it('фильтрует аналитику владельца по выбранному мастеру', async () => {
    analyticsRepository.findMembershipByUserId.mockResolvedValue(
      createMembership(SalonRole.OWNER),
    );
    analyticsRepository.findMasterContext.mockResolvedValue(MASTER_ROWS[1]);
    analyticsRepository.findBookings.mockResolvedValue([
      { ...BOOKING_ROW, masterId: 'master-1', masterName: 'Анна' },
    ]);

    const analytics = await service.getAnalytics('owner-user', {
      period: '7d',
      masterId: 'master-1',
    });

    expect(analyticsRepository.findMasterContext).toHaveBeenCalledWith(
      'salon-1',
      'master-1',
    );
    expect(analytics.period).toEqual({
      key: '7d',
      from: '2026-12-12',
      to: '2026-12-18',
      granularity: 'day',
    });
    expect(analytics.selectedMasterId).toBe('master-1');
    expect(analytics.selectedMasterName).toBe('Анна');
    expect(analytics.masters).toHaveLength(2);
    expect(analyticsRepository.findBookings).toHaveBeenCalledWith(
      'salon-1',
      { masterId: 'master-1', from: '2026-12-12', to: '2026-12-18' },
    );
    expect(analyticsRepository.findBookingWindows).toHaveBeenCalledWith(
      'salon-1',
      { masterId: 'master-1', from: '2026-12-12', to: '2026-12-18' },
    );
    expect(analyticsRepository.findClientFirstVisits).toHaveBeenCalledWith(
      'salon-1',
      'master-1',
    );
    expect(analytics.byMaster).toHaveLength(1);
    expect(analytics.byMaster[0].masterName).toBe('Анна');
  });

  it('не передаёт фильтр дат в репозиторий за всё время', async () => {
    analyticsRepository.findMembershipByUserId.mockResolvedValue(
      createMembership(SalonRole.OWNER),
    );

    const analytics = await service.getAnalytics('owner-user', {
      period: 'all',
    });

    expect(analyticsRepository.findBookings).toHaveBeenCalledWith('salon-1', {
      masterId: undefined,
    });
    expect(analyticsRepository.findBookingWindows).toHaveBeenCalledWith(
      'salon-1',
      { masterId: undefined },
    );
    expect(analytics.period).toEqual({
      key: 'all',
      from: '2026-12-18',
      to: '2026-12-18',
      granularity: 'month',
    });
  });

  it('выбрасывает NotFoundException, если выбранный владельцем мастер не найден', async () => {
    analyticsRepository.findMembershipByUserId.mockResolvedValue(
      createMembership(SalonRole.OWNER),
    );
    analyticsRepository.findMasterContext.mockResolvedValue(null);

    await expect(
      service.getAnalytics('owner-user', { masterId: 'unknown' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(analyticsRepository.findBookings).not.toHaveBeenCalled();
    expect(analyticsRepository.findBookingWindows).not.toHaveBeenCalled();
  });

  it('для мастера принудительно ограничивает данные его membership', async () => {
    analyticsRepository.findMembershipByUserId.mockResolvedValue(
      createMembership(SalonRole.MASTER),
    );

    const analytics = await service.getAnalytics('master-user');

    expect(analytics.role).toBe(SalonRole.MASTER);
    expect(analytics.selectedMasterId).toBe('master-1');
    expect(analytics.selectedMasterName).toBe('Анна');
    expect(analytics.masters).toEqual([]);
    expect(analytics.salon.mastersCount).toBe(2);
    expect(analyticsRepository.findMasterContext).not.toHaveBeenCalled();
    expect(analyticsRepository.findBookings).toHaveBeenCalledWith(
      'salon-1',
      { masterId: 'master-1', from: '2026-11-19', to: '2026-12-18' },
    );
    expect(analyticsRepository.findBookingWindows).toHaveBeenCalledWith(
      'salon-1',
      { masterId: 'master-1', from: '2026-11-19', to: '2026-12-18' },
    );
    expect(analyticsRepository.findClientFirstVisits).toHaveBeenCalledWith(
      'salon-1',
      'master-1',
    );
    expect(analytics.byMaster).toHaveLength(1);
    expect(analytics.byMaster[0]).toMatchObject({
      masterId: 'master-1',
      masterName: 'Анна',
    });
  });

  it('запрещает мастеру запрашивать аналитику другого мастера', async () => {
    analyticsRepository.findMembershipByUserId.mockResolvedValue(
      createMembership(SalonRole.MASTER),
    );

    await expect(
      service.getAnalytics('master-user', { masterId: 'master-2' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(analyticsRepository.findBookings).not.toHaveBeenCalled();
    expect(analyticsRepository.findBookingWindows).not.toHaveBeenCalled();
    expect(analyticsRepository.findClientFirstVisits).not.toHaveBeenCalled();
  });

  it('отклоняет некорректный период', async () => {
    await expect(
      service.getAnalytics('owner-user', { period: 'week' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(analyticsRepository.findMembershipByUserId).not.toHaveBeenCalled();
  });

  it('выбрасывает NotFoundException, если салон не найден', async () => {
    analyticsRepository.findMembershipByUserId.mockResolvedValue(null);

    await expect(service.getAnalytics('unknown-user')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
