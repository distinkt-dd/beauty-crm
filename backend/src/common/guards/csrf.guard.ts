import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { isAllowedOrigin } from '../config/cors.js';

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
    const origin = req.get('origin');
    if (!origin && !req.headers.cookie) return true; // Non-browser bearer clients.
    if (
      !origin ||
      !isAllowedOrigin(origin) ||
      req.get('x-csrf-protection') !== '1'
    ) {
      throw new ForbiddenException('Недопустимый источник запроса');
    }
    return true;
  }
}
