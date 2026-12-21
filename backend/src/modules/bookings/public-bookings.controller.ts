import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type {
  TPublicBooking,
  TPublicSalon,
  TPublicSchedule,
} from '../../common/types/public-booking.js';
import { BookingsService } from './bookings.service.js';
import { CreatePublicBookingDto } from './dto/create-public-booking.dto.js';
import { UpdatePublicBookingDto } from './dto/update-public-booking.dto.js';

@Controller('public/salons/:slug')
export class PublicBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  getSalon(@Param('slug') slug: string): Promise<TPublicSalon> {
    return this.bookingsService.getPublicSalon(slug);
  }

  @Get('schedule')
  getSchedule(
    @Param('slug') slug: string,
    @Query('masterId') masterId?: string,
  ): Promise<TPublicSchedule> {
    return this.bookingsService.getPublicSchedule(slug, masterId);
  }

  @Get('bookings')
  getClientBookings(
    @Param('slug') slug: string,
    @Query('phone') phone?: string,
  ): Promise<TPublicBooking[]> {
    return this.bookingsService.getPublicClientBookings(slug, phone);
  }

  @Post('bookings')
  createBooking(
    @Param('slug') slug: string,
    @Body() dto: CreatePublicBookingDto,
  ): Promise<TPublicBooking> {
    return this.bookingsService.createPublicBooking(slug, dto);
  }

  @Patch('bookings/:bookingId')
  updateBooking(
    @Param('slug') slug: string,
    @Param('bookingId') bookingId: string,
    @Body() dto: UpdatePublicBookingDto,
  ): Promise<TPublicBooking> {
    return this.bookingsService.updatePublicBooking(slug, bookingId, dto);
  }
}
