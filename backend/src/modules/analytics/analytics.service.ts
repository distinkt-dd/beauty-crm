import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ANALYTICS_PERIODS,
  type TAnalytics,
  type TAnalyticsPeriod,
} from '../../common/types/analytics.js';
import { SalonRole } from '../../generated/prisma/client.js';
import {
  buildAnalytics,
  getAnalyticsRepositoryDateRange,
} from './analytics.builder.js';
import {
  AnalyticsRepository,
  type TAnalyticsMembershipContext,
} from './repositories/analytics.repository.js';

const DEFAULT_PERIOD: TAnalyticsPeriod = '30d';

export type TAnalyticsQuery = {
  period?: string;
  masterId?: string;
};

function parsePeriod(value: string | undefined): TAnalyticsPeriod {
  const normalized = value?.trim();
  if (!normalized) {
    return DEFAULT_PERIOD;
  }
  if (
    !(ANALYTICS_PERIODS as readonly string[]).includes(normalized)
  ) {
    throw new BadRequestException('Некорректный период аналитики!');
  }
  return normalized as TAnalyticsPeriod;
}

function getMembershipName(membership: TAnalyticsMembershipContext): string {
  return membership.user.name ?? membership.user.email;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly analyticsRepository: AnalyticsRepository) {}

  async getAnalytics(
    userId: string,
    query: TAnalyticsQuery = {},
  ): Promise<TAnalytics> {
    const period = parsePeriod(query.period);
    const membership =
      await this.analyticsRepository.findMembershipByUserId(userId);
    if (!membership) {
      throw new NotFoundException(
        'Салон не найден! Сначала настройте профиль!',
      );
    }

    const requestedMasterId = query.masterId?.trim() || undefined;
    let selectedMasterId: string | null = null;
    let selectedMasterName: string | null = null;

    if (membership.role === SalonRole.MASTER) {
      if (requestedMasterId && requestedMasterId !== membership.id) {
        throw new ForbiddenException(
          'Недостаточно прав для просмотра чужой аналитики!',
        );
      }
      selectedMasterId = membership.id;
      selectedMasterName = getMembershipName(membership);
    } else if (requestedMasterId) {
      const master = await this.analyticsRepository.findMasterContext(
        membership.salonId,
        requestedMasterId,
      );
      if (!master) {
        throw new NotFoundException('Мастер не найден!');
      }
      selectedMasterId = master.id;
      selectedMasterName = master.user.name ?? master.user.email;
    }

    const today = new Date();
    const dateRange = getAnalyticsRepositoryDateRange(period, today, membership.salon.timezone);
    const filters = {
      masterId: selectedMasterId ?? undefined,
      ...dateRange,
    };
    const [masters, servicesCount, bookings, windows, firstVisits] =
      await Promise.all([
        this.analyticsRepository.findMasters(membership.salonId),
        this.analyticsRepository.countServices(membership.salonId),
        this.analyticsRepository.findBookings(membership.salonId, filters),
        this.analyticsRepository.findBookingWindows(
          membership.salonId,
          filters,
        ),
        this.analyticsRepository.findClientFirstVisits(
          membership.salonId,
          selectedMasterId ?? undefined,
        ),
      ]);

    return buildAnalytics({
      role: membership.role,
      today,
      period,
      membership: {
        id: membership.id,
        name: getMembershipName(membership),
      },
      salon: {
        id: membership.salon.id,
        name: membership.salon.name,
        bookingStepMinutes: membership.salon.bookingStepMinutes,
        timezone: membership.salon.timezone,
        servicesCount,
      },
      masters: masters.map(master => ({
        id: master.id,
        name: master.user.name ?? master.user.email,
      })),
      selectedMasterId,
      selectedMasterName,
      bookings,
      windows,
      firstVisits,
    });
  }
}
