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
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type {
  TSalon,
  TSalonInvitation,
  TSalonJoinRequest,
  TSalonMaster,
} from '../../common/types/salon.js';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { InviteMasterDto } from './dto/invite-master.dto.js';
import { UpdateMasterDto } from './dto/update-master.dto.js';
import { UpdateSalonDto } from './dto/update-salon.dto.js';
import { SalonsService } from './salons.service.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('salons')
export class SalonsController {
  constructor(private readonly salonsService: SalonsService) {}

  @Get('current')
  @UseGuards(JwtAuthGuard)
  getCurrentSalon(@Req() req: AuthenticatedRequest): Promise<TSalon> {
    return this.salonsService.getCurrentSalon(req.user.id);
  }

  @Patch('current')
  @UseGuards(JwtAuthGuard)
  updateCurrentSalon(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateSalonDto,
  ): Promise<TSalon> {
    return this.salonsService.updateCurrentSalon(req.user.id, dto);
  }

  @Get('current/join-requests')
  @UseGuards(JwtAuthGuard)
  getJoinRequests(
    @Req() req: AuthenticatedRequest,
  ): Promise<TSalonJoinRequest[]> {
    return this.salonsService.getJoinRequests(req.user.id);
  }

  @Post('current/join-requests/:requestId/approve')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  approveJoinRequest(
    @Req() req: AuthenticatedRequest,
    @Param('requestId') requestId: string,
  ): Promise<void> {
    return this.salonsService.approveJoinRequest(req.user.id, requestId);
  }

  @Post('current/join-requests/:requestId/reject')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  rejectJoinRequest(
    @Req() req: AuthenticatedRequest,
    @Param('requestId') requestId: string,
  ): Promise<void> {
    return this.salonsService.rejectJoinRequest(req.user.id, requestId);
  }

  @Get('current/invitations')
  @UseGuards(JwtAuthGuard)
  getInvitations(
    @Req() req: AuthenticatedRequest,
  ): Promise<TSalonInvitation[]> {
    return this.salonsService.getInvitations(req.user.id);
  }

  @Post('current/invitations')
  @UseGuards(JwtAuthGuard)
  inviteMaster(
    @Req() req: AuthenticatedRequest,
    @Body() dto: InviteMasterDto,
  ): Promise<TSalonInvitation> {
    return this.salonsService.inviteMaster(req.user.id, dto);
  }

  @Delete('current/invitations/:invitationId')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  deleteInvitation(
    @Req() req: AuthenticatedRequest,
    @Param('invitationId') invitationId: string,
  ): Promise<void> {
    return this.salonsService.deleteInvitation(req.user.id, invitationId);
  }

  @Get('current/masters')
  @UseGuards(JwtAuthGuard)
  getMasters(@Req() req: AuthenticatedRequest): Promise<TSalonMaster[]> {
    return this.salonsService.getMasters(req.user.id);
  }

  @Patch('current/masters/:masterId')
  @UseGuards(JwtAuthGuard)
  updateMaster(
    @Req() req: AuthenticatedRequest,
    @Param('masterId') masterId: string,
    @Body() dto: UpdateMasterDto,
  ): Promise<TSalonMaster> {
    return this.salonsService.updateMaster(req.user.id, masterId, dto);
  }

  @Delete('current/masters/:masterId')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  deleteMaster(
    @Req() req: AuthenticatedRequest,
    @Param('masterId') masterId: string,
  ): Promise<void> {
    return this.salonsService.deleteMaster(req.user.id, masterId);
  }
}
