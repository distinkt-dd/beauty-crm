import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  TModule,
  TSalonMembershipAccess,
  TSalonModule,
} from '../../common/types/module.js';
import { ModuleStatus, SalonRole } from '../../generated/prisma/client.js';
import { ConnectModuleDto } from './dto/connect-module.dto.js';
import { ModulesRepository } from './repositories/modules.repository.js';

@Injectable()
export class ModulesService {
  constructor(private readonly modulesRepository: ModulesRepository) {}

  getCatalog(): Promise<TModule[]> {
    return this.modulesRepository.findAllModules();
  }

  async getCurrentSalon(userId: string): Promise<{
    salonId: string;
    modules: TSalonModule[];
  }> {
    const salon = await this.modulesRepository.findCurrentSalon(userId);
    if (!salon) {
      throw new ForbiddenException(
        'Сначала настройте профиль и салон!',
      );
    }

    return {
      salonId: salon.id,
      modules: await this.modulesRepository.findSalonModules(salon.id),
    };
  }

  async getSalonModules(
    userId: string,
    salonId: string,
  ): Promise<TSalonModule[]> {
    await this.getMembership(userId, salonId);

    return this.modulesRepository.findSalonModules(salonId);
  }

  async connectModule(
    userId: string,
    salonId: string,
    dto: ConnectModuleDto,
  ): Promise<TSalonModule> {
    await this.getOwnerMembership(userId, salonId);

    const module = await this.modulesRepository.findModuleById(dto.moduleId);
    if (!module) {
      throw new NotFoundException('Модуль не найден!');
    }

    if (module.status === ModuleStatus.IN_DEVELOPMENT) {
      throw new ForbiddenException(
        `Модуль «${module.title}» ещё в разработке и не может быть подключён!`,
      );
    }

    const existingConnection = await this.modulesRepository.findSalonModule(
      salonId,
      dto.moduleId,
    );
    if (existingConnection) {
      throw new ConflictException('Модуль уже подключён к салону!');
    }

    let parentId: string | null = null;
    if (dto.parentModuleId) {
      const parentConnection = await this.modulesRepository.findSalonModule(
        salonId,
        dto.parentModuleId,
      );
      if (!parentConnection) {
        throw new NotFoundException(
          'Родительский модуль не подключён к салону!',
        );
      }
      parentId = parentConnection.id;
    }

    return this.modulesRepository.connectModule({
      salonId,
      moduleId: dto.moduleId,
      parentId,
    });
  }

  async disconnectModule(
    userId: string,
    salonId: string,
    moduleId: string,
  ): Promise<void> {
    await this.getOwnerMembership(userId, salonId);

    const existingConnection = await this.modulesRepository.findSalonModule(
      salonId,
      moduleId,
    );
    if (!existingConnection) {
      throw new NotFoundException('Модуль не подключён к салону!');
    }

    await this.modulesRepository.disconnectModule(salonId, moduleId);
  }

  private async getMembership(
    userId: string,
    salonId: string,
  ): Promise<TSalonMembershipAccess> {
    const membership = await this.modulesRepository.findMembership(
      salonId,
      userId,
    );
    if (!membership) {
      throw new ForbiddenException('Нет доступа к салону!');
    }

    return membership;
  }

  private async getOwnerMembership(
    userId: string,
    salonId: string,
  ): Promise<TSalonMembershipAccess> {
    const membership = await this.getMembership(userId, salonId);
    if (membership.role !== SalonRole.OWNER) {
      throw new ForbiddenException(
        'Недостаточно прав для управления модулями салона!',
      );
    }

    return membership;
  }
}
