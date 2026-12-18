import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import type { TAnalytics } from '../../common/types/analytics.js';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AnalyticsService } from './analytics.service.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('salons/current/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getAnalytics(
    @Req() req: AuthenticatedRequest,
    @Query('period') period?: string,
    @Query('masterId') masterId?: string,
  ): Promise<TAnalytics> {
    return this.analyticsService.getAnalytics(req.user.id, {
      period,
      masterId,
    });
  }
}
