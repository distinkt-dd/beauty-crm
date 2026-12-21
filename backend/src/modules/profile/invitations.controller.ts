import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type {
  TInvitationInfo,
  TUserProfile,
} from '../../common/types/profile.js';
import type { TUserPublic } from '../../common/types/user.js';
import { ApiRate } from '../../common/guards/api-rate.guard.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AcceptInvitationDto } from './dto/accept-invitation.dto.js';
import { ProfileService } from './profile.service.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('invitations')
export class InvitationsController {
  constructor(private readonly profileService: ProfileService) {}

  @ApiRate('invitation')
  @Get(':token')
  getInvitation(@Param('token') token: string): Promise<TInvitationInfo> {
    return this.profileService.getInvitationByToken(token);
  }

  @Post(':token/accept')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  acceptInvitation(
    @Req() req: AuthenticatedRequest,
    @Param('token') token: string,
    @Body() dto: AcceptInvitationDto,
  ): Promise<TUserProfile> {
    return this.profileService.acceptInvitationByToken(
      req.user.id,
      req.user.email,
      token,
      dto,
    );
  }

  @Post(':token/decline')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  declineInvitation(
    @Req() req: AuthenticatedRequest,
    @Param('token') token: string,
  ): Promise<TUserProfile> {
    return this.profileService.declineInvitationByToken(
      req.user.id,
      req.user.email,
      token,
    );
  }
}
