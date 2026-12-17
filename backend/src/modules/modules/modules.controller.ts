import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import type { TUserPublic } from '../../common/types/user.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ConnectModuleDto } from './dto/connect-module.dto.js';
import { ModulesService } from './modules.service.js';

type AuthenticatedRequest = Request & { user: TUserPublic };

@Controller('modules')
@UseGuards(JwtAuthGuard)
export class ModulesController {
  constructor(private readonly modulesService: ModulesService) {}

  @Get()
  getCatalog() {
    return this.modulesService.getCatalog();
  }

  @Get('salons/:salonId')
  getSalonModules(
    @Req() req: AuthenticatedRequest,
    @Param('salonId') salonId: string,
  ) {
    return this.modulesService.getSalonModules(req.user.id, salonId);
  }

  @Post('salons/:salonId')
  connectModule(
    @Req() req: AuthenticatedRequest,
    @Param('salonId') salonId: string,
    @Body() dto: ConnectModuleDto,
  ) {
    return this.modulesService.connectModule(req.user.id, salonId, dto);
  }

  @Delete('salons/:salonId/:moduleId')
  @HttpCode(204)
  disconnectModule(
    @Req() req: AuthenticatedRequest,
    @Param('salonId') salonId: string,
    @Param('moduleId') moduleId: string,
  ): Promise<void> {
    return this.modulesService.disconnectModule(
      req.user.id,
      salonId,
      moduleId,
    );
  }
}
