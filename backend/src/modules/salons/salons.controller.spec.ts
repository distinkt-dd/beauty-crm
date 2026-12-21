import { Test, TestingModule } from '@nestjs/testing';
import type { Request } from 'express';
import type {
  TSalonInvitation,
  TSalonMaster,
} from '../../common/types/salon.js';
import type { TUserPublic } from '../../common/types/user.js';
import { SalonRole } from '../../generated/prisma/client.js';
import { SalonsController } from './salons.controller.js';
import { SalonsService } from './salons.service.js';
import type { UpdateMasterDto } from './dto/update-master.dto.js';

const NOW = new Date('2026-12-17T10:00:00.000Z');

const USER: TUserPublic = {
  id: 'user-owner',
  email: 'owner@example.com',
  phone: '+79990000000',
  createdAt: NOW,
};

const request = { user: USER } as unknown as Request & {
  user: TUserPublic;
};

const MASTER: TSalonMaster = {
  id: 'master-1',
  salonId: 'salon-1',
  userId: 'user-master',
  role: SalonRole.MASTER,
  createdAt: NOW,
  updatedAt: NOW,
  user: {
    id: 'user-master',
    email: 'master@example.com',
    name: 'Анна',
    phone: '+79991234567',
  },
};

const INVITATION: TSalonInvitation = {
  id: 'invitation-1',
  email: 'master@example.com',
  token: 'invitation-token-1',
  status: 'PENDING',
  createdAt: NOW,
  updatedAt: NOW,
};

describe('SalonsController', () => {
  let controller: SalonsController;

  const salonsService = {
    getMasters: vi.fn(),
    updateMaster: vi.fn(),
    deleteMaster: vi.fn(),
    deleteInvitation: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SalonsController],
      providers: [{ provide: SalonsService, useValue: salonsService }],
    }).compile();

    controller = module.get<SalonsController>(SalonsController);
  });

  it('GET /salons/current/masters возвращает мастеров текущего владельца', async () => {
    salonsService.getMasters.mockResolvedValue([MASTER]);

    await expect(controller.getMasters(request)).resolves.toEqual([MASTER]);
    expect(salonsService.getMasters).toHaveBeenCalledWith(USER.id);
  });

  it('PATCH /salons/current/masters/:masterId передаёт данные в сервис', async () => {
    const dto: UpdateMasterDto = {
      name: 'Анна Петрова',
      phone: '+79991112233',
    };
    salonsService.updateMaster.mockResolvedValue(MASTER);

    await expect(
      controller.updateMaster(request, MASTER.id, dto),
    ).resolves.toEqual(MASTER);
    expect(salonsService.updateMaster).toHaveBeenCalledWith(
      USER.id,
      MASTER.id,
      dto,
    );
  });

  it('DELETE /salons/current/masters/:masterId удаляет мастера через сервис', async () => {
    salonsService.deleteMaster.mockResolvedValue(undefined);

    await expect(
      controller.deleteMaster(request, MASTER.id),
    ).resolves.toBeUndefined();
    expect(salonsService.deleteMaster).toHaveBeenCalledWith(
      USER.id,
      MASTER.id,
    );
  });

  it('DELETE /salons/current/invitations/:invitationId удаляет приглашение через сервис', async () => {
    salonsService.deleteInvitation.mockResolvedValue(undefined);

    await expect(
      controller.deleteInvitation(request, INVITATION.id),
    ).resolves.toBeUndefined();
    expect(salonsService.deleteInvitation).toHaveBeenCalledWith(
      USER.id,
      INVITATION.id,
    );
  });

  it('не перехватывает ошибку сервиса при удалении мастера', async () => {
    salonsService.deleteMaster.mockRejectedValue(new Error('forbidden'));

    await expect(
      controller.deleteMaster(request, MASTER.id),
    ).rejects.toThrow('forbidden');
  });
});
