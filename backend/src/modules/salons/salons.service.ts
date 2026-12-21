import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type {
  TSalon,
  TSalonInvitation,
  TSalonJoinRequest,
  TSalonMaster,
} from '../../common/types/salon.js';
import { SalonRole } from '../../generated/prisma/client.js';
import { InviteMasterDto } from './dto/invite-master.dto.js';
import { UpdateMasterDto } from './dto/update-master.dto.js';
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
      userId,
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
      token: randomBytes(24).toString('hex'),
    }, userId);
  }

  async deleteInvitation(
    userId: string,
    invitationId: string,
  ): Promise<void> {
    const salon = await this.getOwnerSalon(userId);
    const invitation = await this.salonsRepository.findInvitation(
      salon.id,
      invitationId,
    );
    if (!invitation) {
      throw new NotFoundException('Приглашение не найдено!');
    }

    const deleted = await this.salonsRepository.deleteInvitation(
      salon.id,
      invitation.id,
      userId,
    );
    if (!deleted) {
      throw new NotFoundException('Приглашение не найдено!');
    }
  }

  async getMasters(userId: string): Promise<TSalonMaster[]> {
    const salon = await this.getOwnerSalon(userId);
    return this.salonsRepository.findMasters(salon.id);
  }

  async updateMaster(
    userId: string,
    masterId: string,
    dto: UpdateMasterDto,
  ): Promise<TSalonMaster> {
    const salon = await this.getOwnerSalon(userId);
    const master = await this.salonsRepository.findMaster(salon.id, masterId);
    if (!master) {
      throw new NotFoundException('Мастер не найден!');
    }
    if (dto.name === undefined && dto.phone === undefined) {
      throw new BadRequestException('Укажите данные для обновления мастера!');
    }

    if (dto.phone !== undefined && dto.phone !== master.user.phone) {
      const existingUser = await this.salonsRepository.findUserByPhone(
        dto.phone,
        master.userId,
      );
      if (existingUser) {
        throw new ConflictException(
          'Пользователь с таким телефоном уже существует!',
        );
      }
    }

    await this.salonsRepository.updateMasterUser(master.userId, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
    }, { salonId: salon.id, masterId: master.id, actorUserId: userId });

    const updatedMaster = await this.salonsRepository.findMaster(
      salon.id,
      master.id,
    );
    if (!updatedMaster) {
      throw new NotFoundException('Мастер не найден!');
    }

    return updatedMaster;
  }

  async deleteMaster(userId: string, masterId: string): Promise<void> {
    const salon = await this.getOwnerSalon(userId);
    const master = await this.salonsRepository.findMaster(salon.id, masterId);
    if (!master) {
      throw new NotFoundException('Мастер не найден!');
    }

    const deleted = await this.salonsRepository.deleteMaster(
      salon.id,
      master.id,
      userId,
    );
    if (!deleted) {
      throw new NotFoundException('Мастер не найден!');
    }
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
