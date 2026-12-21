import {
  Body,
  Controller,
  Get,
  Headers,
  UseGuards,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type {
  TPublicBooking,
  TPublicBookingReceipt,
  TPublicSalon,
  TPublicSchedule,
} from '../../common/types/public-booking.js';
import { ApiRate } from '../../common/guards/api-rate.guard.js';
import { PublicBookingsRateGuard } from './public-bookings-rate.guard.js';
import { BookingsService } from './bookings.service.js';
import { CreatePublicBookingDto } from './dto/create-public-booking.dto.js';
import { UpdatePublicBookingDto } from './dto/update-public-booking.dto.js';

@Controller('public/salons/:slug')
export class PublicBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @ApiRate('public-catalog')
  @Get()
  getSalon(@Param('slug') slug: string): Promise<TPublicSalon> {
    return this.bookingsService.getPublicSalon(slug);
  }

  @ApiRate('public-catalog')
  @Get('schedule')
  getSchedule(
    @Param('slug') slug: string,
    @Query('masterId') masterId?: string,
  ): Promise<TPublicSchedule> {
    return this.bookingsService.getPublicSchedule(slug, masterId);
  }

  @Get('bookings/:bookingId')
  @UseGuards(PublicBookingsRateGuard)
  getBooking(
    @Param('slug') slug: string,
    @Param('bookingId') bookingId: string,
    @Headers('authorization') authorization?: string,
  ): Promise<TPublicBooking> {
    return this.bookingsService.getPublicBooking(
      slug,
      bookingId,
      authorization,
    );
  }

  @Post('bookings')
  @UseGuards(PublicBookingsRateGuard)
  createBooking(
    @Param('slug') slug: string,
    @Body() dto: CreatePublicBookingDto,
  ): Promise<TPublicBookingReceipt> {
    return this.bookingsService.createPublicBooking(slug, dto);
  }

  @Patch('bookings/:bookingId')
  @UseGuards(PublicBookingsRateGuard)
  updateBooking(
    @Param('slug') slug: string,
    @Param('bookingId') bookingId: string,
    @Body() dto: UpdatePublicBookingDto,
    @Headers('authorization') authorization?: string,
  ): Promise<TPublicBooking> {
    return this.bookingsService.updatePublicBooking(
      slug,
      bookingId,
      dto,
      authorization,
    );
  }
}
