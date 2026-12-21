import { Module } from '@nestjs/common';
import { BillingController, YooKassaWebhookController } from './billing.controller.js';
import { BillingService } from './billing.service.js';
import { YooKassaClient } from './yookassa.client.js';

@Module({
  controllers: [BillingController, YooKassaWebhookController],
  providers: [BillingService, YooKassaClient],
})
export class BillingModule {}
