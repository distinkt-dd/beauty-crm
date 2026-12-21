import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  TInvitationInfo,
  TUserProfile,
} from '../../common/types/profile.js';
import { buildSalonSlug } from '../../common/utils/salon-slug.js';
import { SalonRole } from '../../generated/prisma/client.js';
import { MAX_SHOWCASE_PHOTOS } from '../uploads/uploads.constants.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { AcceptInvitationDto } from './dto/accept-invitation.dto.js';
import { JoinSalonDto } from './dto/join-salon.dto.js';
import { SetupProfileDto } from './dto/setup-profile.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileRepository } from './repositories/profile.repository.js';

@Injectable()
export class ProfileService {
  constructor(
    private readonly profileRepository: ProfileRepository,
    private readonly uploadsService: UploadsService,
  ) {}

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

  async updateAvatar(
    userId: string,
    file: Express.Multer.File | undefined,
  ): Promise<TUserProfile> {
    const profile = await this.getProfile(userId);
    const avatarUrl = await this.uploadsService.saveImage(file, 'avatars');

    try {
      const updatedProfile = await this.profileRepository.updateAvatar(
        userId,
        avatarUrl,
      );
      if (!updatedProfile) {
        throw new NotFoundException('Профиль не найден!');
      }
      await this.uploadsService.deleteByUrl(profile.avatarUrl);
      return updatedProfile;
    } catch (error) {
      await this.uploadsService.deleteByUrl(avatarUrl);
      throw error;
    }
  }

  async removeAvatar(userId: string): Promise<TUserProfile> {
    const profile = await this.getProfile(userId);
    if (!profile.avatarUrl) {
      return profile;
    }

    const updatedProfile = await this.profileRepository.updateAvatar(
      userId,
      null,
    );
    if (!updatedProfile) {
      throw new NotFoundException('Профиль не найден!');
    }
    await this.uploadsService.deleteByUrl(profile.avatarUrl);
    return updatedProfile;
  }

  async addShowcasePhoto(
    userId: string,
    file: Express.Multer.File | undefined,
  ): Promise<TUserProfile> {
    await this.getProfile(userId);
    const photosCount =
      await this.profileRepository.countShowcasePhotos(userId);
    if (photosCount >= MAX_SHOWCASE_PHOTOS) {
      throw new ConflictException(
        `Можно загрузить не более ${MAX_SHOWCASE_PHOTOS} фотографий для витрины!`,
      );
    }

    const url = await this.uploadsService.saveImage(file, 'showcase');
    try {
      await this.profileRepository.createShowcasePhoto(userId, url);
      return await this.getProfile(userId);
    } catch (error) {
      await this.uploadsService.deleteByUrl(url);
      throw error;
    }
  }

  async deleteShowcasePhoto(
    userId: string,
    photoId: string,
  ): Promise<TUserProfile> {
    const photo = await this.profileRepository.findShowcasePhoto(
      userId,
      photoId,
    );
    if (!photo) {
      throw new NotFoundException('Фотография не найдена!');
    }

    const deleted = await this.profileRepository.deleteShowcasePhoto(
      userId,
      photoId,
    );
    if (!deleted) {
      throw new NotFoundException('Фотография не найдена!');
    }
    await this.uploadsService.deleteByUrl(photo.url);
    return this.getProfile(userId);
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

  async getInvitationByToken(token: string): Promise<TInvitationInfo> {
    const normalizedToken = token.trim();
    const invitation =
      await this.profileRepository.findInvitationByToken(normalizedToken);
    if (!invitation) {
      throw new NotFoundException('Приглашение не найдено!');
    }

    return {
      salonName: invitation.salonName,
      email: invitation.email,
      status: invitation.status,
    };
  }

  async acceptInvitationByToken(
    userId: string,
    email: string,
    token: string,
    dto: AcceptInvitationDto,
  ): Promise<TUserProfile> {
    const normalizedToken = token.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const invitation =
      await this.profileRepository.findInvitationByToken(normalizedToken);
    if (!invitation) {
      throw new NotFoundException('Приглашение не найдено!');
    }
    if (invitation.email !== normalizedEmail) {
      throw new ForbiddenException(
        'Приглашение отправлено на другой email. Войдите под email, указанным в приглашении.',
      );
    }
    if (invitation.status !== 'PENDING') {
      throw new ConflictException('Приглашение уже обработано!');
    }

    const profile = await this.getProfile(userId);
    if (profile.salon) {
      throw new ConflictException('Вы уже состоите в салоне!');
    }
    const name = dto.name?.trim() || profile.name?.trim();
    if (!name || name.length < 2) {
      throw new BadRequestException('Укажите имя мастера!');
    }

    const accepted = await this.profileRepository.acceptInvitationByToken({
      invitationId: invitation.id,
      token: normalizedToken,
      email: normalizedEmail,
      salonId: invitation.salonId,
      userId,
      name,
    });
    if (!accepted) {
      throw new ConflictException('Приглашение уже обработано!');
    }

    return this.getProfile(userId);
  }

  async declineInvitationByToken(
    userId: string,
    email: string,
    token: string,
  ): Promise<TUserProfile> {
    const normalizedToken = token.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const invitation =
      await this.profileRepository.findInvitationByToken(normalizedToken);
    if (!invitation) {
      throw new NotFoundException('Приглашение не найдено!');
    }
    if (invitation.email !== normalizedEmail) {
      throw new ForbiddenException(
        'Приглашение отправлено на другой email. Войдите под email, указанным в приглашении.',
      );
    }
    if (invitation.status !== 'PENDING') {
      throw new ConflictException('Приглашение уже обработано!');
    }

    const declined = await this.profileRepository.declineInvitationByToken(
      normalizedToken,
      normalizedEmail,
    );
    if (!declined) {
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
