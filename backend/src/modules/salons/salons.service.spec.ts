import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type {
  TSalon,
  TSalonInvitation,
  TSalonMaster,
} from '../../common/types/salon.js';
import { SalonRole } from '../../generated/prisma/client.js';
import { SalonsRepository } from './repositories/salons.repository.js';
import { SalonsService } from './salons.service.js';

const NOW = new Date('2026-12-17T10:00:00.000Z');

const OWNER_SALON: TSalon = {
  id: 'salon-1',
  name: 'Studio Beauty',
  slug: 'studio-beauty',
  role: SalonRole.OWNER,
  createdAt: NOW,
  updatedAt: NOW,
};

const MASTER_SALON: TSalon = {
  ...OWNER_SALON,
  role: SalonRole.MASTER,
};

const MASTER: TSalonMaster = {
  id: 'master-1',
  salonId: OWNER_SALON.id,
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

const UPDATED_MASTER: TSalonMaster = {
  ...MASTER,
  updatedAt: new Date('2026-12-18T10:00:00.000Z'),
  user: {
    ...MASTER.user,
    name: 'Анна Петрова',
    phone: '+79991112233',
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

describe('SalonsService', () => {
  let service: SalonsService;

  const salonsRepository = {
    findCurrentSalon: vi.fn(),
    findMasters: vi.fn(),
    findMaster: vi.fn(),
    findUserByPhone: vi.fn(),
    updateMasterUser: vi.fn(),
    deleteMaster: vi.fn(),
    findInvitation: vi.fn(),
    deleteInvitation: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalonsService,
        { provide: SalonsRepository, useValue: salonsRepository },
      ],
    }).compile();

    service = module.get<SalonsService>(SalonsService);
  });

  describe('getMasters', () => {
    it('возвращает список мастеров для владельца салона', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMasters.mockResolvedValue([MASTER]);

      await expect(service.getMasters('user-owner')).resolves.toEqual([
        MASTER,
      ]);
      expect(salonsRepository.findMasters).toHaveBeenCalledWith(
        OWNER_SALON.id,
      );
    });

    it('запрещает мастеру получать список мастеров', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(MASTER_SALON);

      await expect(service.getMasters('user-master')).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(salonsRepository.findMasters).not.toHaveBeenCalled();
    });

    it('выбрасывает NotFoundException, если салон не найден', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(null);

      await expect(service.getMasters('user-owner')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('updateMaster', () => {
    it('обновляет имя и телефон мастера и возвращает обновлённую запись', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster
        .mockResolvedValueOnce(MASTER)
        .mockResolvedValueOnce(UPDATED_MASTER);
      salonsRepository.findUserByPhone.mockResolvedValue(null);
      salonsRepository.updateMasterUser.mockResolvedValue(undefined);

      await expect(
        service.updateMaster('user-owner', MASTER.id, {
          name: 'Анна Петрова',
          phone: '+79991112233',
        }),
      ).resolves.toEqual(UPDATED_MASTER);
      expect(salonsRepository.findUserByPhone).toHaveBeenCalledWith(
        '+79991112233',
        MASTER.userId,
      );
      expect(salonsRepository.updateMasterUser).toHaveBeenCalledWith(
        MASTER.userId,
        { name: 'Анна Петрова', phone: '+79991112233' },
        { salonId: OWNER_SALON.id, masterId: MASTER.id, actorUserId: 'user-owner' },
      );
    });

    it('обновляет только имя, если телефон не передан', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster
        .mockResolvedValueOnce(MASTER)
        .mockResolvedValueOnce({
          ...MASTER,
          user: { ...MASTER.user, name: 'Анна Петрова' },
        });
      salonsRepository.updateMasterUser.mockResolvedValue(undefined);

      await service.updateMaster('user-owner', MASTER.id, {
        name: 'Анна Петрова',
      });

      expect(salonsRepository.findUserByPhone).not.toHaveBeenCalled();
      expect(salonsRepository.updateMasterUser).toHaveBeenCalledWith(
        MASTER.userId,
        { name: 'Анна Петрова' },
        { salonId: OWNER_SALON.id, masterId: MASTER.id, actorUserId: 'user-owner' },
      );
    });

    it('не проверяет уникальность, если телефон не изменился', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster
        .mockResolvedValueOnce(MASTER)
        .mockResolvedValueOnce(MASTER);
      salonsRepository.updateMasterUser.mockResolvedValue(undefined);

      await service.updateMaster('user-owner', MASTER.id, {
        phone: MASTER.user.phone,
      });

      expect(salonsRepository.findUserByPhone).not.toHaveBeenCalled();
      expect(salonsRepository.updateMasterUser).toHaveBeenCalledWith(
        MASTER.userId,
        { phone: MASTER.user.phone },
        { salonId: OWNER_SALON.id, masterId: MASTER.id, actorUserId: 'user-owner' },
      );
    });

    it('отклоняет телефон, уже занятый другим пользователем', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster.mockResolvedValue(MASTER);
      salonsRepository.findUserByPhone.mockResolvedValue({ id: 'user-other' });

      await expect(
        service.updateMaster('user-owner', MASTER.id, {
          phone: '+79991112233',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(salonsRepository.updateMasterUser).not.toHaveBeenCalled();
    });

    it('требует хотя бы одно поле для обновления', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster.mockResolvedValue(MASTER);

      await expect(
        service.updateMaster('user-owner', MASTER.id, {}),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(salonsRepository.updateMasterUser).not.toHaveBeenCalled();
    });

    it('выбрасывает NotFoundException, если мастер не найден в салоне', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster.mockResolvedValue(null);

      await expect(
        service.updateMaster('user-owner', MASTER.id, { name: 'Анна' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(salonsRepository.updateMasterUser).not.toHaveBeenCalled();
    });

    it('запрещает мастеру редактировать мастеров салона', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(MASTER_SALON);

      await expect(
        service.updateMaster('user-master', MASTER.id, { name: 'Анна' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(salonsRepository.findMaster).not.toHaveBeenCalled();
      expect(salonsRepository.updateMasterUser).not.toHaveBeenCalled();
    });
  });

  describe('deleteMaster', () => {
    it('увольняет мастера из салона по запросу владельца', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster.mockResolvedValue(MASTER);
      salonsRepository.deleteMaster.mockResolvedValue(true);

      await expect(
        service.deleteMaster('user-owner', MASTER.id),
      ).resolves.toBeUndefined();
      expect(salonsRepository.deleteMaster).toHaveBeenCalledWith(
        OWNER_SALON.id,
        MASTER.id,
        'user-owner',
      );
    });

    it('запрещает мастеру увольнять мастеров, даже самого себя', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(MASTER_SALON);

      await expect(
        service.deleteMaster('user-master', MASTER.id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(salonsRepository.findMaster).not.toHaveBeenCalled();
      expect(salonsRepository.deleteMaster).not.toHaveBeenCalled();
    });

    it('выбрасывает NotFoundException, если мастер не найден', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster.mockResolvedValue(null);

      await expect(
        service.deleteMaster('user-owner', MASTER.id),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(salonsRepository.deleteMaster).not.toHaveBeenCalled();
    });

    it('выбрасывает NotFoundException, если удаление не затронуло запись', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findMaster.mockResolvedValue(MASTER);
      salonsRepository.deleteMaster.mockResolvedValue(false);

      await expect(
        service.deleteMaster('user-owner', MASTER.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('deleteInvitation', () => {
    it('удаляет ожидающее приглашение по запросу владельца', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findInvitation.mockResolvedValue({
        id: INVITATION.id,
      });
      salonsRepository.deleteInvitation.mockResolvedValue(true);

      await expect(
        service.deleteInvitation('user-owner', INVITATION.id),
      ).resolves.toBeUndefined();
      expect(salonsRepository.deleteInvitation).toHaveBeenCalledWith(
        OWNER_SALON.id,
        INVITATION.id,
        'user-owner',
      );
    });

    it('запрещает мастеру удалять приглашения салона', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(MASTER_SALON);

      await expect(
        service.deleteInvitation('user-master', INVITATION.id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(salonsRepository.findInvitation).not.toHaveBeenCalled();
      expect(salonsRepository.deleteInvitation).not.toHaveBeenCalled();
    });

    it('выбрасывает NotFoundException, если приглашение не найдено', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findInvitation.mockResolvedValue(null);

      await expect(
        service.deleteInvitation('user-owner', INVITATION.id),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(salonsRepository.deleteInvitation).not.toHaveBeenCalled();
    });

    it('выбрасывает NotFoundException, если приглашение уже удалено', async () => {
      salonsRepository.findCurrentSalon.mockResolvedValue(OWNER_SALON);
      salonsRepository.findInvitation.mockResolvedValue({
        id: INVITATION.id,
      });
      salonsRepository.deleteInvitation.mockResolvedValue(false);

      await expect(
        service.deleteInvitation('user-owner', INVITATION.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
