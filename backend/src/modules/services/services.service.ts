import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { TService } from '../../common/types/service.js';
import { SalonRole } from '../../generated/prisma/client.js';
import { MAX_SERVICE_PHOTOS } from '../uploads/uploads.constants.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';
import { ServicesRepository } from './repositories/services.repository.js';

@Injectable()
export class ServicesService {
  constructor(
    private readonly servicesRepository: ServicesRepository,
    private readonly uploadsService: UploadsService,
  ) {}

  async getServices(userId: string): Promise<TService[]> {
    const salon = await this.getOwnerSalon(userId);
    return this.servicesRepository.findServices(salon.id);
  }

  async getService(userId: string, serviceId: string): Promise<TService> {
    const salon = await this.getOwnerSalon(userId);
    return this.getSalonService(salon.id, serviceId);
  }

  async createService(
    userId: string,
    dto: CreateServiceDto,
  ): Promise<TService> {
    const salon = await this.getOwnerSalon(userId);

    return this.servicesRepository.createService(salon.id, {
      name: dto.name,
      description: this.normalizeDescription(dto.description),
      price: dto.price,
      ...(dto.durationMinutes !== undefined ? { durationMinutes: dto.durationMinutes } : {}),
    }, userId);
  }

  async updateService(
    userId: string,
    serviceId: string,
    dto: UpdateServiceDto,
  ): Promise<TService> {
    const salon = await this.getOwnerSalon(userId);
    await this.getSalonService(salon.id, serviceId);

    if (
      dto.name === undefined &&
      dto.description === undefined &&
      dto.price === undefined &&
      dto.durationMinutes === undefined
    ) {
      throw new BadRequestException('Укажите данные для обновления услуги!');
    }

    return this.servicesRepository.updateService(serviceId, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.description !== undefined
        ? { description: this.normalizeDescription(dto.description) }
        : {}),
      ...(dto.price !== undefined ? { price: dto.price } : {}),
      ...(dto.durationMinutes !== undefined ? { durationMinutes: dto.durationMinutes } : {}),
    }, salon.id, userId);
  }

  async deleteService(userId: string, serviceId: string): Promise<void> {
    const salon = await this.getOwnerSalon(userId);
    const service = await this.getSalonService(salon.id, serviceId);
    const deleted = await this.servicesRepository.deleteService(
      salon.id,
      service.id,
      userId,
    );
    if (!deleted) {
      throw new NotFoundException('Услуга не найдена!');
    }

    await Promise.all(
      service.photos.map((photo) =>
        this.uploadsService.deleteByUrl(photo.url),
      ),
    );
  }

  async addPhoto(
    userId: string,
    serviceId: string,
    file: Express.Multer.File | undefined,
  ): Promise<TService> {
    const salon = await this.getOwnerSalon(userId);
    await this.getSalonService(salon.id, serviceId);

    const photosCount = await this.servicesRepository.countPhotos(serviceId);
    if (photosCount >= MAX_SERVICE_PHOTOS) {
      throw new ConflictException(
        `Можно загрузить не более ${MAX_SERVICE_PHOTOS} фотографий для услуги!`,
      );
    }

    const url = await this.uploadsService.saveImage(file, 'services');
    try {
      await this.servicesRepository.createPhoto(serviceId, url, salon.id, userId);
      return await this.getSalonService(salon.id, serviceId);
    } catch (error) {
      await this.uploadsService.deleteByUrl(url);
      throw error;
    }
  }

  async deletePhoto(
    userId: string,
    serviceId: string,
    photoId: string,
  ): Promise<TService> {
    const salon = await this.getOwnerSalon(userId);
    await this.getSalonService(salon.id, serviceId);

    const photo = await this.servicesRepository.findPhoto(serviceId, photoId);
    if (!photo) {
      throw new NotFoundException('Фотография услуги не найдена!');
    }

    const deleted = await this.servicesRepository.deletePhoto(
      serviceId,
      photoId,
      salon.id,
      userId,
    );
    if (!deleted) {
      throw new NotFoundException('Фотография услуги не найдена!');
    }
    await this.uploadsService.deleteByUrl(photo.url);

    return this.getSalonService(salon.id, serviceId);
  }

  private normalizeDescription(
    description: string | null | undefined,
  ): string | null {
    const trimmed = description?.trim();
    return trimmed ? trimmed : null;
  }

  private async getSalonService(
    salonId: string,
    serviceId: string,
  ): Promise<TService> {
    const service = await this.servicesRepository.findService(
      salonId,
      serviceId,
    );
    if (!service) {
      throw new NotFoundException('Услуга не найдена!');
    }

    return service;
  }

  private async getOwnerSalon(
    userId: string,
  ): Promise<{ id: string; role: SalonRole }> {
    const membership =
      await this.servicesRepository.findMembershipByUserId(userId);
    if (!membership) {
      throw new NotFoundException('Салон не найден! Сначала настройте профиль!');
    }
    if (membership.role !== SalonRole.OWNER) {
      throw new ForbiddenException(
        'Недостаточно прав для управления услугами!',
      );
    }

    return { id: membership.salonId, role: membership.role };
  }
}
