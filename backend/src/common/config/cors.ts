const localOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
];

export function getAllowedOrigins(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const configured = env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (!configured?.length) {
    if (env.NODE_ENV === 'production') {
      throw new Error('Production requires a nonempty CORS_ORIGINS allowlist');
    }
    return localOrigins;
  }

  return [
    ...new Set(
      configured.map((origin) => {
        const url = new URL(origin);
        if (
          url.origin !== origin ||
          !['http:', 'https:'].includes(url.protocol) ||
          (env.NODE_ENV === 'production' && url.protocol !== 'https:')
        ) {
          throw new Error(
            'CORS_ORIGINS must contain exact origins without paths (HTTPS in production)',
          );
        }
        return url.origin;
      }),
    ),
  ];
}

export function isAllowedOrigin(origin: string): boolean {
  return getAllowedOrigins().includes(origin);
}

export const corsOptions = {
  origin: (
    origin: string | undefined,
    callback: (error: Error | null, allowed: boolean) => void,
  ) => {
    callback(null, origin !== undefined && isAllowedOrigin(origin));
  },
  credentials: true,
  exposedHeaders: ['Retry-After'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Protection'],
};
