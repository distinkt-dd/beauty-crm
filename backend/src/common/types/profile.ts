import type {
  InvitationStatus,
  JoinRequestStatus,
  SalonRole,
} from '../../generated/prisma/client.js';

export type TProfileSalon = {
  id: string;
  name: string;
  slug: string;
  role: SalonRole;
};

export type TProfileJoinRequest = {
  id: string;
  salonId: string;
  salonName: string;
  status: JoinRequestStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type TProfileInvitation = {
  id: string;
  salonId: string;
  salonName: string;
  email: string;
  status: InvitationStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type TInvitationInfo = {
  salonName: string;
  email: string;
  status: InvitationStatus;
};

export type TProfileShowcasePhoto = {
  id: string;
  url: string;
  createdAt: Date;
};

export type TUserProfile = {
  id: string;
  email: string;
  phone: string;
  name: string | null;
  role: SalonRole | null;
  avatarUrl: string | null;
  isProfileCompleted: boolean;
  salon: TProfileSalon | null;
  joinRequest: TProfileJoinRequest | null;
  invitations: TProfileInvitation[];
  showcasePhotos: TProfileShowcasePhoto[];
  createdAt: Date;
};
