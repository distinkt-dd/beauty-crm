import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { ApiRate } from '../../common/guards/api-rate.guard.js';
import type { TService } from '../../common/types/service.js';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { IMAGE_UPLOAD_OPTIONS } from '../uploads/image-upload.options.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';
import { ServicesService } from './services.service.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('salons/current/services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getServices(@Req() req: AuthenticatedRequest): Promise<TService[]> {
    return this.servicesService.getServices(req.user.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  createService(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateServiceDto,
  ): Promise<TService> {
    return this.servicesService.createService(req.user.id, dto);
  }

  @Get(':serviceId')
  @UseGuards(JwtAuthGuard)
  getService(
    @Req() req: AuthenticatedRequest,
    @Param('serviceId') serviceId: string,
  ): Promise<TService> {
    return this.servicesService.getService(req.user.id, serviceId);
  }

  @Patch(':serviceId')
  @UseGuards(JwtAuthGuard)
  updateService(
    @Req() req: AuthenticatedRequest,
    @Param('serviceId') serviceId: string,
    @Body() dto: UpdateServiceDto,
  ): Promise<TService> {
    return this.servicesService.updateService(req.user.id, serviceId, dto);
  }

  @Delete(':serviceId')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  deleteService(
    @Req() req: AuthenticatedRequest,
    @Param('serviceId') serviceId: string,
  ): Promise<void> {
    return this.servicesService.deleteService(req.user.id, serviceId);
  }

  @Post(':serviceId/photos')
  @UseGuards(JwtAuthGuard)
  @ApiRate('upload')
  @UseInterceptors(FileInterceptor('file', IMAGE_UPLOAD_OPTIONS))
  addPhoto(
    @Req() req: AuthenticatedRequest,
    @Param('serviceId') serviceId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<TService> {
    return this.servicesService.addPhoto(req.user.id, serviceId, file);
  }

  @Delete(':serviceId/photos/:photoId')
  @UseGuards(JwtAuthGuard)
  deletePhoto(
    @Req() req: AuthenticatedRequest,
    @Param('serviceId') serviceId: string,
    @Param('photoId') photoId: string,
  ): Promise<TService> {
    return this.servicesService.deletePhoto(req.user.id, serviceId, photoId);
  }
}
