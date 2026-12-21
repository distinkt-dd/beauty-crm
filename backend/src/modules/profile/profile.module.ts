import { Module } from '@nestjs/common';
import { UploadsModule } from '../uploads/uploads.module.js';
import { InvitationsController } from './invitations.controller.js';
import { ProfileController } from './profile.controller.js';
import { ProfileService } from './profile.service.js';
import { ProfileRepository } from './repositories/profile.repository.js';

@Module({
  imports: [UploadsModule],
  controllers: [InvitationsController, ProfileController],
  providers: [ProfileService, ProfileRepository],
})
export class ProfileModule {}
