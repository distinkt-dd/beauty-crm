import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  TSalon,
  TSalonInvitation,
  TSalonJoinRequest,
} from '../../common/types/salon.js';
import { SalonRole } from '../../generated/prisma/client.js';
import { InviteMasterDto } from './dto/invite-master.dto.js';
import { UpdateSalonDto } from './dto/update-salon.dto.js';
import { SalonsRepository } from './repositories/salons.repository.js';

@Injectable()
export class SalonsService {
  constructor(private readonly salonsRepository: SalonsRepository) {}

  async getCurrentSalon(userId: string): Promise<TSalon> {
    const salon = await this.salonsRepository.findCurrentSalon(userId);
    if (!salon) {
      throw new NotFoundException('Салон не найден! Сначала настройте профиль!');
    }

    return salon;
  }

  async updateCurrentSalon(
    userId: string,
    dto: UpdateSalonDto,
  ): Promise<TSalon> {
    const salon = await this.getOwnerSalon(userId);
    const updatedSalon = await this.salonsRepository.updateSalonName(
      salon.id,
      dto.name,
    );

    return {
      ...updatedSalon,
      role: salon.role,
    };
  }

  async getJoinRequests(userId: string): Promise<TSalonJoinRequest[]> {
    const salon = await this.getOwnerSalon(userId);
    return this.salonsRepository.findJoinRequests(salon.id);
  }

  async approveJoinRequest(
    userId: string,
    requestId: string,
  ): Promise<void> {
    const salon = await this.getOwnerSalon(userId);
    const request = await this.salonsRepository.findJoinRequest(
      salon.id,
      requestId,
    );
    if (!request) {
      throw new NotFoundException('Запрос на вступление не найден!');
    }
    if (request.status !== 'PENDING') {
      throw new ConflictException('Запрос уже обработан!');
    }

    const membership = await this.salonsRepository.findMembershipByUserId(
      request.userId,
    );
    if (membership) {
      throw new ConflictException('Пользователь уже состоит в салоне!');
    }

    const approved = await this.salonsRepository.approveJoinRequest(
      salon.id,
      request.id,
      request.userId,
    );
    if (!approved) {
      throw new ConflictException('Запрос уже обработан!');
    }
  }

  async rejectJoinRequest(userId: string, requestId: string): Promise<void> {
    const salon = await this.getOwnerSalon(userId);
    const request = await this.salonsRepository.findJoinRequest(
      salon.id,
      requestId,
    );
    if (!request) {
      throw new NotFoundException('Запрос на вступление не найден!');
    }
    if (request.status !== 'PENDING') {
      throw new ConflictException('Запрос уже обработан!');
    }

    const rejected = await this.salonsRepository.rejectJoinRequest(
      salon.id,
      request.id,
    );
    if (!rejected) {
      throw new ConflictException('Запрос уже обработан!');
    }
  }

  async getInvitations(userId: string): Promise<TSalonInvitation[]> {
    const salon = await this.getOwnerSalon(userId);
    return this.salonsRepository.findInvitations(salon.id);
  }

  async inviteMaster(
    userId: string,
    dto: InviteMasterDto,
  ): Promise<TSalonInvitation> {
    const salon = await this.getOwnerSalon(userId);
    const target = await this.salonsRepository.findUserByEmail(dto.email);

    if (target?.id === userId) {
      throw new ConflictException('Нельзя пригласить самого себя!');
    }
    if (target) {
      if (target.role && target.role !== SalonRole.MASTER) {
        throw new ConflictException('Пригласить можно только мастера!');
      }
      if (target.memberships.length > 0) {
        throw new ConflictException('Пользователь уже состоит в салоне!');
      }
    }

    const existingInvitation =
      await this.salonsRepository.findPendingInvitation(salon.id, dto.email);
    if (existingInvitation) {
      throw new ConflictException('Приглашение уже отправлено!');
    }

    return this.salonsRepository.createInvitation({
      salonId: salon.id,
      email: dto.email,
    });
  }

  private async getOwnerSalon(userId: string): Promise<TSalon> {
    const salon = await this.getCurrentSalon(userId);
    if (salon.role !== SalonRole.OWNER) {
      throw new ForbiddenException(
        'Недостаточно прав для управления салоном!',
      );
    }

    return salon;
  }
}
