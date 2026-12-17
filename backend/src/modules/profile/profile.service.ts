import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { TUserProfile } from '../../common/types/profile.js';
import { buildSalonSlug } from '../../common/utils/salon-slug.js';
import { SalonRole } from '../../generated/prisma/client.js';
import { JoinSalonDto } from './dto/join-salon.dto.js';
import { SetupProfileDto } from './dto/setup-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileRepository } from './repositories/profile.repository.js';

@Injectable()
export class ProfileService {
  constructor(private readonly profileRepository: ProfileRepository) {}

  async getProfile(userId: string): Promise<TUserProfile> {
    const profile = await this.profileRepository.findProfileByUserId(userId);
    if (!profile) {
      throw new NotFoundException('Профиль не найден!');
    }

    return profile;
  }

  async setupProfile(
    userId: string,
    dto: SetupProfileDto,
  ): Promise<TUserProfile> {
    const existingProfile =
      await this.profileRepository.findProfileByUserId(userId);
    if (!existingProfile) {
      throw new NotFoundException('Профиль не найден!');
    }

    if (existingProfile.isProfileCompleted) {
      throw new ConflictException('Профиль уже настроен!');
    }

    if (dto.role === SalonRole.OWNER) {
      if (!dto.salonName) {
        throw new BadRequestException('Укажите название салона!');
      }

      await this.profileRepository.setupOwnerProfile({
        userId,
        name: dto.name,
        salonName: dto.salonName,
        slug: buildSalonSlug(dto.salonName, userId),
      });

      return this.getProfile(userId);
    }

    if (!dto.joinMode) {
      throw new BadRequestException(
        'Выберите, как вступить в салон: отправить запрос или ждать приглашение!',
      );
    }

    if (dto.joinMode === 'REQUEST') {
      if (!dto.salonId) {
        throw new BadRequestException('Укажите ID салона!');
      }

      const salon = await this.profileRepository.findSalonForJoin(
        dto.salonId,
      );
      if (!salon) {
        throw new NotFoundException('Салон не найден!');
      }

      await this.profileRepository.setupMasterProfile(userId, dto.name);
      await this.profileRepository.createJoinRequest(userId, salon.id);
      return this.getProfile(userId);
    }

    await this.profileRepository.setupMasterProfile(userId, dto.name);
    return this.getProfile(userId);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<TUserProfile> {
    const profile = await this.profileRepository.updateUserName(
      userId,
      dto.name,
    );
    if (!profile) {
      throw new NotFoundException('Профиль не найден!');
    }

    return profile;
  }

  async requestJoinSalon(
    userId: string,
    dto: JoinSalonDto,
  ): Promise<TUserProfile> {
    const profile = await this.getProfile(userId);
    if (profile.role !== SalonRole.MASTER) {
      throw new ForbiddenException(
        'Отправить запрос на вступление может только мастер!',
      );
    }
    if (profile.salon) {
      throw new ConflictException('Вы уже состоите в салоне!');
    }
    if (profile.joinRequest?.status === 'PENDING') {
      throw new ConflictException('Запрос на вступление уже отправлен!');
    }

    const salon = await this.profileRepository.findSalonForJoin(dto.salonId);
    if (!salon) {
      throw new NotFoundException('Салон не найден!');
    }

    await this.profileRepository.createJoinRequest(userId, salon.id);
    return this.getProfile(userId);
  }

  async cancelJoinRequest(userId: string): Promise<TUserProfile> {
    await this.profileRepository.cancelPendingJoinRequests(userId);
    return this.getProfile(userId);
  }

  async acceptInvitation(
    userId: string,
    email: string,
    invitationId: string,
  ): Promise<TUserProfile> {
    const profile = await this.getProfile(userId);
    if (profile.role !== SalonRole.MASTER) {
      throw new ForbiddenException(
        'Принять приглашение может только мастер!',
      );
    }
    if (profile.salon) {
      throw new ConflictException('Вы уже состоите в салоне!');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const invitation = await this.profileRepository.findReceivedInvitation(
      invitationId,
      normalizedEmail,
    );
    if (!invitation) {
      throw new NotFoundException('Приглашение не найдено!');
    }
    if (invitation.status !== 'PENDING') {
      throw new ConflictException('Приглашение уже обработано!');
    }

    const accepted = await this.profileRepository.acceptInvitation(
      invitation.id,
      normalizedEmail,
      userId,
      invitation.salonId,
    );
    if (!accepted) {
      throw new ConflictException('Приглашение уже обработано!');
    }

    return this.getProfile(userId);
  }

  async declineInvitation(
    userId: string,
    email: string,
    invitationId: string,
  ): Promise<TUserProfile> {
    const normalizedEmail = email.trim().toLowerCase();
    const invitation = await this.profileRepository.findReceivedInvitation(
      invitationId,
      normalizedEmail,
    );
    if (!invitation) {
      throw new NotFoundException('Приглашение не найдено!');
    }

    const declined = await this.profileRepository.declineInvitation(
      invitation.id,
      normalizedEmail,
    );
    if (!declined) {
      throw new ConflictException('Приглашение уже обработано!');
    }

    return this.getProfile(userId);
  }
}
