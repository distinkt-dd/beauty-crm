import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { createHash } from 'node:crypto';
import { normalizePhone } from '../auth/dto/registration-user.dto.js';

const WINDOW_MS = 60_000;
const MAX_KEYS = 25_000;
type Bucket = { count: number; resetAt: number };

@Injectable()
export class PublicBookingsRateGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();
  private lastCleanup = 0;

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    if (now - this.lastCleanup >= WINDOW_MS) {
      for (const [key, bucket] of this.buckets) {
        if (bucket.resetAt <= now) this.buckets.delete(key);
      }
      this.lastCleanup = now;
    }
    // Express uses the socket unless a deployment explicitly configures trusted proxies.
    // Never use a caller-supplied forwarding header as the client identifier.
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const write = req.method === 'POST' || req.method === 'PATCH';
    this.consume('ip:' + ip, 60, now, res);
    if (write) this.consume('write:' + ip, 12, now, res);
    if (req.method === 'POST') {
      const phone = normalizePhone(req.body?.clientPhone);
      if (typeof phone === 'string' && /^\+7\d{10}$/.test(phone)) {
        const key = createHash('sha256').update(phone).digest('hex');
        this.consume('create:' + key, 5, now, res);
      }
    }
    return true;
  }

  private consume(
    key: string,
    limit: number,
    now: number,
    res: Response,
  ): void {
    const existing = this.buckets.get(key);
    if (existing && existing.resetAt > now) {
      if (existing.count >= limit) this.reject(existing.resetAt - now, res);
      existing.count += 1;
      return;
    }
    if (!existing && this.buckets.size >= MAX_KEYS) this.reject(WINDOW_MS, res);
    this.buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
  }

  private reject(retryMs: number, res: Response): never {
    res.setHeader('Retry-After', String(Math.ceil(retryMs / 1000)));
    throw new HttpException(
      'Слишком много запросов. Попробуйте позже.',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
