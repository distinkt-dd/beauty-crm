import 'dotenv/config';

const MIN_SECRET_LENGTH = 16;

export function getJwtSecret(): string {
  const value = process.env.JWT_SECRET?.trim();
  if (!value || value.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET is required and must be at least ${MIN_SECRET_LENGTH} characters`,
    );
  }
  return value;
}

function getSeconds(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer (seconds)`);
  }
  return value;
}

export function getAccessTokenTtlSeconds(): number {
  return getSeconds('JWT_ACCESS_TTL_SECONDS', 24 * 60 * 60);
}

export function getRefreshTokenTtlSeconds(): number {
  return getSeconds('JWT_REFRESH_TTL_SECONDS', 90 * 24 * 60 * 60);
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}
