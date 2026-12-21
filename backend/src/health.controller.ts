import {
  Controller,
  Get,
  Header,
  ServiceUnavailableException,
} from '@nestjs/common';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ApiRate } from './common/guards/api-rate.guard.js';
import { PrismaService } from './prisma/prisma.service.js';

@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @ApiRate('health-probe')
  @Get('health')
  @Header('Cache-Control', 'no-store')
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async ready(): Promise<{ status: 'ok' }> {
    try {
      const expected = readdirSync(resolve('prisma', 'migrations'), {
        withFileTypes: true,
      }).filter((entry) => entry.isDirectory());
      const rows = await this.prisma.$queryRaw<
        { migration_name: string; finished_at: Date | null }[]
      >`
        SELECT migration_name, finished_at
        FROM "_prisma_migrations"
        WHERE rolled_back_at IS NULL
      `;
      const applied = new Set(
        rows.filter((row) => row.finished_at).map((row) => row.migration_name),
      );
      if (
        !expected.length ||
        rows.some((row) => !row.finished_at) ||
        expected.some((entry) => !applied.has(entry.name))
      ) {
        throw new Error('Migrations not ready');
      }
    } catch {
      throw new ServiceUnavailableException('Service is not ready');
    }
    return { status: 'ok' };
  }
}
