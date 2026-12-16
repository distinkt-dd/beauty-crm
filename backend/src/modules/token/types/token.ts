export type TokenPayload = {
  id: string;
  email: string;
};

export type AccessTokenPayload = {
  sub: string;
  email: string;
  type: 'access';
  jti: string;
};

export type RefreshTokenPayload = {
  sub: string;
  email: string;
  type: 'refresh';
  jti: string;
};

export type GeneratedRefreshToken = {
  token: string;
  jti: string;
  tokenHash: string;
  expiresAt: Date;
};
