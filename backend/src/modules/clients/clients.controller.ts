import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import type { TClient } from '../../common/types/client.js';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ClientsService } from './clients.service.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('salons/current/clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getClients(@Req() req: AuthenticatedRequest): Promise<TClient[]> {
    return this.clientsService.getClients(req.user.id);
  }
}
