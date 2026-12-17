import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { TUserProfile } from '../../common/types/profile.js';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { JoinSalonDto } from './dto/join-salon.dto.js';
import { SetupProfileDto } from './dto/setup-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileService } from './profile.service.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() req: AuthenticatedRequest): Promise<TUserProfile> {
    return this.profileService.getProfile(req.user.id);
  }

  @Post('setup')
  @UseGuards(JwtAuthGuard)
  setupProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: SetupProfileDto,
  ): Promise<TUserProfile> {
    return this.profileService.setupProfile(req.user.id, dto);
  }

  @Patch()
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ): Promise<TUserProfile> {
    return this.profileService.updateProfile(req.user.id, dto);
  }

  @Post('join-request')
  @UseGuards(JwtAuthGuard)
  requestJoinSalon(
    @Req() req: AuthenticatedRequest,
    @Body() dto: JoinSalonDto,
  ): Promise<TUserProfile> {
    return this.profileService.requestJoinSalon(req.user.id, dto);
  }

  @Delete('join-request')
  @UseGuards(JwtAuthGuard)
  cancelJoinRequest(
    @Req() req: AuthenticatedRequest,
  ): Promise<TUserProfile> {
    return this.profileService.cancelJoinRequest(req.user.id);
  }

  @Post('invitations/:invitationId/accept')
  @UseGuards(JwtAuthGuard)
  acceptInvitation(
    @Req() req: AuthenticatedRequest,
    @Param('invitationId') invitationId: string,
  ): Promise<TUserProfile> {
    return this.profileService.acceptInvitation(
      req.user.id,
      req.user.email,
      invitationId,
    );
  }

  @Post('invitations/:invitationId/decline')
  @UseGuards(JwtAuthGuard)
  declineInvitation(
    @Req() req: AuthenticatedRequest,
    @Param('invitationId') invitationId: string,
  ): Promise<TUserProfile> {
    return this.profileService.declineInvitation(
      req.user.id,
      req.user.email,
      invitationId,
    );
  }
}
