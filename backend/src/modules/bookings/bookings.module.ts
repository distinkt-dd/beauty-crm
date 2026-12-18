import { Module } from '@nestjs/common';
import { BookingWindowsService } from './booking-windows.service.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { BookingsRepository } from './repositories/bookings.repository.js';

@Module({
  controllers: [BookingsController],
  providers: [BookingsService, BookingWindowsService, BookingsRepository],
})
export class BookingsModule {}
