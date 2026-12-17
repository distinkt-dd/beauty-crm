import type {
  ModuleStatus,
  SalonRole,
} from '../../generated/prisma/client.js';

export type TModule = {
  id: string;
  title: string;
  description: string;
  category: string;
  features: string[];
  status: ModuleStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type TSalonModule = {
  id: string;
  salonId: string;
  moduleId: string;
  parentId: string | null;
  connectedAt: Date;
  module: TModule;
};

export type TSalonMembershipAccess = {
  role: SalonRole;
};
