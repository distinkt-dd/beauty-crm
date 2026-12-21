import { Injectable } from '@nestjs/common';
import type { TService } from '../../../common/types/service.js';
import {
  Prisma,
  SalonRole,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

const SERVICE_SELECT = {
  id: true,
  salonId: true,
  name: true,
  description: true,
  price: true,
  durationMinutes: true,
  photos: {
    select: {
      id: true,
      url: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'asc' },
  },
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.ServiceSelect;

export type TServiceUpdateData = {
  name?: string;
  description?: string | null;
  price?: number;
  durationMinutes?: number;
};

@Injectable()
export class ServicesRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findMembershipByUserId(
    userId: string,
  ): Promise<{ salonId: string; role: SalonRole } | null> {
    return this.prismaService.salonMembership.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: {
        salonId: true,
        role: true,
      },
    });
  }

  async findServices(salonId: string): Promise<TService[]> {
    return this.prismaService.service.findMany({
      where: { salonId },
      select: SERVICE_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async findService(
    salonId: string,
    serviceId: string,
  ): Promise<TService | null> {
    return this.prismaService.service.findFirst({
      where: { id: serviceId, salonId },
      select: SERVICE_SELECT,
    });
  }

  async createService(
    salonId: string,
    data: { name: string; description: string | null; price: number; durationMinutes?: number },
  ): Promise<TService> {
    return this.prismaService.service.create({
      data: {
        salonId,
        ...data,
      },
      select: SERVICE_SELECT,
    });
  }

  async updateService(
    serviceId: string,
    data: TServiceUpdateData,
  ): Promise<TService> {
    return this.prismaService.service.update({
      where: { id: serviceId },
      data,
      select: SERVICE_SELECT,
    });
  }

  async deleteService(
    salonId: string,
    serviceId: string,
  ): Promise<boolean> {
    const deleted = await this.prismaService.service.deleteMany({
      where: { id: serviceId, salonId },
    });

    return deleted.count === 1;
  }

  async countPhotos(serviceId: string): Promise<number> {
    return this.prismaService.servicePhoto.count({
      where: { serviceId },
    });
  }

  async createPhoto(serviceId: string, url: string): Promise<void> {
    await this.prismaService.servicePhoto.create({
      data: { serviceId, url },
      select: { id: true },
    });
  }

  async findPhoto(
    serviceId: string,
    photoId: string,
  ): Promise<{ id: string; url: string } | null> {
    return this.prismaService.servicePhoto.findFirst({
      where: { id: photoId, serviceId },
      select: { id: true, url: true },
    });
  }

  async deletePhoto(
    serviceId: string,
    photoId: string,
  ): Promise<boolean> {
    const deleted = await this.prismaService.servicePhoto.deleteMany({
      where: { id: photoId, serviceId },
    });

    return deleted.count === 1;
  }
}
