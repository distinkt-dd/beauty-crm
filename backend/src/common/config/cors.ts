const localOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:8080',
];

export function isAllowedOrigin(origin: string): boolean {
  return localOrigins.includes(origin);
}

export const corsOptions = {
  origin: (
    origin: string | undefined,
    callback: (error: Error | null, allowed: boolean) => void,
  ) => {
    callback(null, origin !== undefined && isAllowedOrigin(origin));
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Protection'],
};
