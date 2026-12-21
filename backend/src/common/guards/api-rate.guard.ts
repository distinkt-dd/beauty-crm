import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import {
  requestAddress,
  RequestRateBuckets,
  type RateLimit,
} from './request-rate.js';

const MINUTE = 60_000;
const GENERAL: RateLimit = { requests: 300, windowMs: MINUTE };
const POLICIES = {
  login: { requests: 12, windowMs: MINUTE },
  register: { requests: 5, windowMs: 10 * MINUTE },
  invitation: { requests: 30, windowMs: MINUTE },
  'public-catalog': { requests: 90, windowMs: MINUTE },
  billing: { requests: 35, windowMs: MINUTE },
  upload: { requests: 20, windowMs: MINUTE },
} satisfies Record<string, RateLimit>;
type Policy = keyof typeof POLICIES;
export const ApiRate = Reflector.createDecorator<Policy | 'health-probe'>();

@Injectable()
export class ApiRateGuard implements CanActivate {
  private readonly general = new RequestRateBuckets();
  private readonly special = new Map<Policy, RequestRateBuckets>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const policy = this.reflector.get(ApiRate, context.getHandler());
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    if (req.method === 'OPTIONS' || policy === 'health-probe') return true;
    const res = http.getResponse<Response>();
    const address = requestAddress(req);
    this.general.consume(address, GENERAL, res);
    if (policy) {
      let buckets = this.special.get(policy);
      if (!buckets) {
        buckets = new RequestRateBuckets();
        this.special.set(policy, buckets);
      }
      buckets.consume(address, POLICIES[policy], res);
    }
    return true;
  }
}
