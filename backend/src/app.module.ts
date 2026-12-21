import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthController } from './health.controller.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ApiRateGuard } from './common/guards/api-rate.guard.js';
import { CsrfGuard } from './common/guards/csrf.guard.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { BillingModule } from './modules/billing/billing.module.js';
import { BookingsModule } from './modules/bookings/bookings.module.js';
import { ClientsModule } from './modules/clients/clients.module.js';
import { ModulesModule } from './modules/modules/modules.module.js';
import { ProfileModule } from './modules/profile/profile.module.js';
import { SalonsModule } from './modules/salons/salons.module.js';
import { ServicesModule } from './modules/services/services.module.js';
import { TokenModule } from './modules/token/token.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    PrismaModule,
    AnalyticsModule,
    AuthModule,
    BillingModule,
    BookingsModule,
    ClientsModule,
    ModulesModule,
    ProfileModule,
    SalonsModule,
    ServicesModule,
    TokenModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ApiRateGuard },
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
