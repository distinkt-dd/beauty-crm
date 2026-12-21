import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import 'dotenv/config';
import { join } from 'node:path';
import { AppModule } from './app.module.js';
import { corsOptions, getAllowedOrigins } from './common/config/cors.js';

async function bootstrap() {
  getAllowedOrigins(); // Fail before accepting requests if the allowlist is invalid.
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Only enable this behind the single ingress proxy on a private network.
  if (process.env.TRUST_SINGLE_PROXY === 'true') app.set('trust proxy', 1);
  app.enableCors(corsOptions);
  app.use(cookieParser());
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
