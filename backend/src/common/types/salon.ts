import type {
  InvitationStatus,
  JoinRequestStatus,
  SalonRole,
} from '../../generated/prisma/client.js';

export type TSalon = {
  id: string;
  name: string;
  slug: string;
  role: SalonRole;
  createdAt: Date;
  updatedAt: Date;
};

export type TSalonJoinRequest = {
  id: string;
  userId: string;
  status: JoinRequestStatus;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    email: string;
    name: string | null;
    phone: string;
  };
};

export type TSalonInvitation = {
  id: string;
  email: string;
  token: string;
  status: InvitationStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type TSalonMaster = {
  id: string;
  salonId: string;
  userId: string;
  role: SalonRole;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    email: string;
    name: string | null;
    phone: string;
  };
};
