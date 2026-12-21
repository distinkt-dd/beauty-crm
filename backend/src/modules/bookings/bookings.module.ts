import { PublicBookingsRateGuard } from './public-bookings-rate.guard.js';
import { Module } from '@nestjs/common';
import { BookingWindowsService } from './booking-windows.service.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { PublicBookingsController } from './public-bookings.controller.js';
import { BookingsRepository } from './repositories/bookings.repository.js';

@Module({
  controllers: [BookingsController, PublicBookingsController],
  providers: [
    PublicBookingsRateGuard,
    BookingsService,
    BookingWindowsService,
    BookingsRepository,
  ],
})
export class BookingsModule {}
