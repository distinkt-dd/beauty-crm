export type TUserPublic = {
  id: string;
  email: string;
  phone: string;
  createdAt: Date;
};

export type TTokenPair = {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
};

export type TUserResponse = TTokenPair & {
  user: TUserPublic;
};

export type TUserPrivate = TUserPublic & { password: string };

export type TUserForRelation = {
  email: string;
  phone: string;
  hashPassword: string;
};
