import {
  Body, Controller, Get, Header, HttpCode, Param, ParseUUIDPipe, Post, Req, UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiRate } from '../../common/guards/api-rate.guard.js';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { BillingService } from './billing.service.js';

type OwnerRequest = Request & { user: TUserPublic };

@Controller('salons/current/billing')
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  status(@Req() req: OwnerRequest) {
    return this.billing.status(req.user.id);
  }

  @Post('checkout')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiRate('billing')
  checkout(@Req() req: OwnerRequest) {
    return this.billing.checkout(req.user.id);
  }

  @Post('payments/:paymentId/refresh')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiRate('billing')
  refresh(@Req() req: OwnerRequest, @Param('paymentId', new ParseUUIDPipe()) paymentId: string) {
    return this.billing.refresh(req.user.id, paymentId);
  }
}

@Controller('billing/yookassa')
export class YooKassaWebhookController {
  constructor(private readonly billing: BillingService) {}

  @Post('webhook')
  @HttpCode(200)
  async webhook(@Body() body: { type?: string; event?: string; object?: { id?: unknown } } | undefined) {
    if (body?.type === 'notification' &&
      (body.event === 'payment.succeeded' || body.event === 'payment.canceled') &&
      typeof body.object?.id === 'string') {
      await this.billing.handleNotification(body.object.id);
    }
    return { ok: true };
  }
}
