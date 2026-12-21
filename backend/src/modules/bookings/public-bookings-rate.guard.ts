import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { createHash } from 'node:crypto';
import {
  requestAddress,
  RequestRateBuckets,
} from '../../common/guards/request-rate.js';
import { normalizePhone } from '../auth/dto/registration-user.dto.js';

const WINDOW_MS = 60_000;

@Injectable()
export class PublicBookingsRateGuard implements CanActivate {
  private readonly buckets = new RequestRateBuckets();

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    res.setHeader('Cache-Control', 'no-store');
    const ip = requestAddress(req);
    this.buckets.consume(
      'ip:' + ip,
      { requests: 60, windowMs: WINDOW_MS },
      res,
    );
    if (req.method === 'POST' || req.method === 'PATCH') {
      this.buckets.consume(
        'write:' + ip,
        { requests: 12, windowMs: WINDOW_MS },
        res,
      );
    }
    if (req.method === 'POST') {
      const phone = normalizePhone(req.body?.clientPhone);
      if (typeof phone === 'string' && /^\+7\d{10}$/.test(phone)) {
        const key = createHash('sha256').update(phone).digest('hex');
        this.buckets.consume(
          'create:' + key,
          { requests: 5, windowMs: WINDOW_MS },
          res,
        );
      }
    }
    return true;
  }
}
