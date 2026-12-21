import { Injectable } from '@nestjs/common';
import { writeAudit } from '../../../common/audit.js';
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
    actorUserId: string,
  ): Promise<TService> {
    return this.prismaService.$transaction(async (tx) => {
      const service = await tx.service.create({ data: { salonId, ...data }, select: SERVICE_SELECT });
      await writeAudit(tx, salonId, actorUserId, 'SERVICE_CREATED', service.id);
      return service;
    });
  }

  async updateService(
    serviceId: string,
    data: TServiceUpdateData,
    salonId: string,
    actorUserId: string,
  ): Promise<TService> {
    return this.prismaService.$transaction(async (tx) => {
      const service = await tx.service.update({ where: { id: serviceId, salonId }, data, select: SERVICE_SELECT });
      await writeAudit(tx, salonId, actorUserId, 'SERVICE_UPDATED', service.id);
      return service;
    });
  }

  async deleteService(
    salonId: string,
    serviceId: string,
    actorUserId: string,
  ): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const deleted = await tx.service.deleteMany({ where: { id: serviceId, salonId } });
      if (deleted.count !== 1) return false;
      await writeAudit(tx, salonId, actorUserId, 'SERVICE_DELETED', serviceId);
      return true;
    });
  }

  async countPhotos(serviceId: string): Promise<number> {
    return this.prismaService.servicePhoto.count({
      where: { serviceId },
    });
  }

  async createPhoto(serviceId: string, url: string, salonId: string, actorUserId: string): Promise<void> {
    await this.prismaService.$transaction(async (tx) => {
      await tx.servicePhoto.create({
        data: { service: { connect: { id: serviceId, salonId } }, url },
        select: { id: true },
      });
      await writeAudit(tx, salonId, actorUserId, 'SERVICE_UPDATED', serviceId);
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
    salonId: string,
    actorUserId: string,
  ): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const deleted = await tx.servicePhoto.deleteMany({ where: { id: photoId, serviceId, service: { salonId } } });
      if (deleted.count !== 1) return false;
      await writeAudit(tx, salonId, actorUserId, 'SERVICE_UPDATED', serviceId);
      return true;
    });
  }
}
