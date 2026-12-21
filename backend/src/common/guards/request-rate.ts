import { HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { isIP, SocketAddress } from 'node:net';

const CLEANUP_INTERVAL_MS = 60_000;
type Bucket = { count: number; resetAt: number };
export type RateLimit = { requests: number; windowMs: number };

export function requestAddress(req: Request): string {
  // Express derives this from the socket or the explicitly trusted ingress.
  const ip = req.ip ?? req.socket.remoteAddress ?? '';
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) !== 6) return 'unknown';
  const address = new SocketAddress({ family: 'ipv6', address: ip }).address;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(address);
  if (mapped) return mapped[1]!;
  // Group IPv6 privacy addresses in the same /64, regardless of spelling.
  const [left = '', right] = address.split('::');
  const words = left ? left.split(':') : [];
  if (right !== undefined) {
    const tail = right ? right.split(':') : [];
    words.push(
      ...Array<string>(8 - words.length - tail.length).fill('0'),
      ...tail,
    );
  }
  return words.slice(0, 4).join(':') + '::/64';
}

export class RequestRateBuckets {
  private readonly buckets = new Map<string, Bucket>();
  private nextCleanup = 0;

  constructor(private readonly maxKeys = 25_000) {}

  consume(
    key: string,
    limit: RateLimit,
    res: Response,
    now = Date.now(),
  ): void {
    if (now >= this.nextCleanup) {
      this.prune(now);
      this.nextCleanup = now + CLEANUP_INTERVAL_MS;
    }
    const current = this.buckets.get(key);
    if (current && current.resetAt > now) {
      if (current.count >= limit.requests)
        this.reject(current.resetAt - now, res);
      current.count += 1;
      return;
    }
    if (!current && this.buckets.size >= this.maxKeys) {
      this.reject(this.nextCleanup - now, res);
    }
    this.buckets.set(key, { count: 1, resetAt: now + limit.windowMs });
  }

  private prune(now: number): void {
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
  }

  private reject(retryMs: number, res: Response): never {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Retry-After',
      String(Math.max(1, Math.ceil(retryMs / 1000))),
    );
    throw new HttpException(
      'Слишком много запросов. Попробуйте позже.',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
