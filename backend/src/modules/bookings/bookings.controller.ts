import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type {
  TBooking,
  TBookingWindow,
  TBookingWindowLimits,
} from '../../common/types/booking.js';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { BookingWindowsService } from './booking-windows.service.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { CreateBookingWindowDto } from './dto/create-booking-window.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { UpdateBookingWindowLimitsDto } from './dto/update-booking-window-limits.dto.js';
import { UpdateMasterWindowLimitsDto } from './dto/update-master-window-limits.dto.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('salons/current')
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly bookingWindowsService: BookingWindowsService,
  ) {}

  @Get('bookings')
  @UseGuards(JwtAuthGuard)
  getBookings(@Req() req: AuthenticatedRequest): Promise<TBooking[]> {
    return this.bookingsService.getBookings(req.user.id);
  }

  @Get('bookings/:bookingId/status-history')
  @UseGuards(JwtAuthGuard)
  getBookingStatusHistory(
    @Req() req: AuthenticatedRequest,
    @Param('bookingId') bookingId: string,
  ) {
    return this.bookingsService.getBookingStatusHistory(req.user.id, bookingId);
  }

  @Get('audit-log')
  @UseGuards(JwtAuthGuard)
  getAuditLog(@Req() req: AuthenticatedRequest) {
    return this.bookingsService.getAuditLog(req.user.id);
  }

  @Post('bookings')
  @UseGuards(JwtAuthGuard)
  createBooking(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateBookingDto,
  ): Promise<TBooking> {
    return this.bookingsService.createBooking(req.user.id, dto);
  }

  @Patch('bookings/:bookingId')
  @UseGuards(JwtAuthGuard)
  updateBooking(
    @Req() req: AuthenticatedRequest,
    @Param('bookingId') bookingId: string,
    @Body() dto: UpdateBookingDto,
  ): Promise<TBooking> {
    return this.bookingsService.updateBooking(req.user.id, bookingId, dto);
  }

  @Get('booking-windows')
  @UseGuards(JwtAuthGuard)
  getBookingWindows(
    @Req() req: AuthenticatedRequest,
    @Query('month') month?: string,
    @Query('masterId') masterId?: string,
  ): Promise<TBookingWindow[]> {
    return this.bookingWindowsService.getBookingWindows(req.user.id, {
      month,
      masterId,
    });
  }

  @Post('booking-windows')
  @UseGuards(JwtAuthGuard)
  createBookingWindow(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateBookingWindowDto,
  ): Promise<TBookingWindow> {
    return this.bookingWindowsService.createBookingWindow(req.user.id, dto);
  }

  @Delete('booking-windows/:windowId')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  deleteBookingWindow(
    @Req() req: AuthenticatedRequest,
    @Param('windowId') windowId: string,
  ): Promise<void> {
    return this.bookingWindowsService.deleteBookingWindow(
      req.user.id,
      windowId,
    );
  }

  @Get('booking-window-limits')
  @UseGuards(JwtAuthGuard)
  getBookingWindowLimits(
    @Req() req: AuthenticatedRequest,
  ): Promise<TBookingWindowLimits> {
    return this.bookingWindowsService.getBookingWindowLimits(req.user.id);
  }

  @Patch('booking-window-limits')
  @UseGuards(JwtAuthGuard)
  updateGlobalBookingWindowLimits(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateBookingWindowLimitsDto,
  ): Promise<TBookingWindowLimits> {
    return this.bookingWindowsService.updateGlobalBookingWindowLimits(
      req.user.id,
      dto,
    );
  }

  @Patch('booking-window-limits/masters/:masterId')
  @UseGuards(JwtAuthGuard)
  updateMasterBookingWindowLimits(
    @Req() req: AuthenticatedRequest,
    @Param('masterId') masterId: string,
    @Body() dto: UpdateMasterWindowLimitsDto,
  ): Promise<TBookingWindowLimits> {
    return this.bookingWindowsService.updateMasterBookingWindowLimits(
      req.user.id,
      masterId,
      dto,
    );
  }
}
