import { Injectable } from '@nestjs/common';
import type {
  TModule,
  TSalonMembershipAccess,
  TSalonModule,
} from '../../../common/types/module.js';
import { SalonRole } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

export type TConnectSalonModule = {
  salonId: string;
  moduleId: string;
  parentId: string | null;
};

const MODULE_SELECT = {
  id: true,
  title: true,
  description: true,
  category: true,
  features: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

const SALON_MODULE_SELECT = {
  id: true,
  salonId: true,
  moduleId: true,
  parentId: true,
  connectedAt: true,
  module: { select: MODULE_SELECT },
} as const;

@Injectable()
export class ModulesRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findAllModules(): Promise<TModule[]> {
    return this.prismaService.module.findMany({
      select: MODULE_SELECT,
      orderBy: { title: 'asc' },
    });
  }

  async findModuleById(moduleId: string): Promise<TModule | null> {
    return this.prismaService.module.findUnique({
      where: { id: moduleId },
      select: MODULE_SELECT,
    });
  }

  async findMembership(
    salonId: string,
    userId: string,
  ): Promise<TSalonMembershipAccess | null> {
    return this.prismaService.salonMembership.findUnique({
      where: { salonId_userId: { salonId, userId } },
      select: { role: true },
    });
  }

  async findOrCreateOwnedSalon(userId: string): Promise<{ id: string }> {
    const membership = await this.prismaService.salonMembership.findFirst({
      where: { userId, role: SalonRole.OWNER },
      select: { salon: { select: { id: true } } },
      orderBy: { createdAt: 'asc' },
    });

    if (membership) {
      return membership.salon;
    }

    const slug = `salon-${userId}`;
    return this.prismaService.salon.upsert({
      where: { slug },
      update: {},
      create: {
        name: 'Мой салон',
        slug,
        memberships: {
          create: {
            userId,
            role: SalonRole.OWNER,
          },
        },
      },
      select: { id: true },
    });
  }

  async findSalonModules(salonId: string): Promise<TSalonModule[]> {
    return this.prismaService.salonModule.findMany({
      where: { salonId },
      select: SALON_MODULE_SELECT,
      orderBy: { connectedAt: 'asc' },
    });
  }

  async findSalonModule(
    salonId: string,
    moduleId: string,
  ): Promise<TSalonModule | null> {
    return this.prismaService.salonModule.findUnique({
      where: { salonId_moduleId: { salonId, moduleId } },
      select: SALON_MODULE_SELECT,
    });
  }

  async connectModule(data: TConnectSalonModule): Promise<TSalonModule> {
    return this.prismaService.salonModule.create({
      data,
      select: SALON_MODULE_SELECT,
    });
  }

  async disconnectModule(
    salonId: string,
    moduleId: string,
  ): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const target = await tx.salonModule.findUnique({
        where: { salonId_moduleId: { salonId, moduleId } },
        select: { id: true, parentId: true },
      });

      if (!target) {
        return false;
      }

      await tx.salonModule.updateMany({
        where: { salonId, parentId: target.id },
        data: { parentId: target.parentId },
      });

      await tx.salonModule.delete({
        where: { id: target.id },
      });

      return true;
    });
  }
}
