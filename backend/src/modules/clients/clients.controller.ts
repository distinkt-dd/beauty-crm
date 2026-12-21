import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type {
  TClient,
  TClientDetail,
} from '../../common/types/client.js';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ClientsService } from './clients.service.js';
import { UpdateClientNoteDto } from './dto/update-client-note.dto.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('salons/current/clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getClients(@Req() req: AuthenticatedRequest): Promise<TClient[]> {
    return this.clientsService.getClients(req.user.id);
  }

  @Get(':phone')
  @UseGuards(JwtAuthGuard)
  getClientDetail(
    @Req() req: AuthenticatedRequest,
    @Param('phone') phone: string,
  ): Promise<TClientDetail> {
    return this.clientsService.getClientDetail(req.user.id, phone);
  }

  @Patch(':phone')
  @UseGuards(JwtAuthGuard)
  updateClientNote(
    @Req() req: AuthenticatedRequest,
    @Param('phone') phone: string,
    @Body() dto: UpdateClientNoteDto,
  ): Promise<TClientDetail> {
    return this.clientsService.updateClientNote(req.user.id, phone, dto);
  }
}
