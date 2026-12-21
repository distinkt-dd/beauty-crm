import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getJwtSecret } from '../src/common/config/env.js';
import { SalonRole } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const e2eDatabaseUrl = process.env.E2E_DATABASE_URL;

describe.skipIf(!e2eDatabaseUrl)('booking audit (isolated PostgreSQL)', () => {
  let app: INestApplication<App> | undefined;
  let db: PrismaService | undefined;
  const salonIds: string[] = [];
  const userIds: string[] = [];
  let owner: { userId: string; token: string };
  let otherOwner: { userId: string; token: string };
  let master: { userId: string; token: string };
  let salonId: string;
  let serviceId: string;
  let masterId: string;
  const date = '2099-12-01';

  async function createStaff(salonId: string, role: SalonRole) {
    if (!db) throw new Error('test DB unavailable');
    const user = await db.user.create({
      data: {
        email: `${randomUUID()}@example.test`,
        phone: `+79${randomInt(100_000_000, 1_000_000_000)}`,
        password: 'unused-by-test',
        role,
      },
    });
    userIds.push(user.id);
    const membership = await db.salonMembership.create({
      data: { salonId, userId: user.id, role },
    });
    const jwt = new JwtService({ secret: getJwtSecret() });
    return {
      userId: user.id,
      membershipId: membership.id,
      token: jwt.sign({ sub: user.id, type: 'access' }, { expiresIn: '10m' }),
    };
  }

  beforeAll(async () => {
    const url = new URL(e2eDatabaseUrl ?? '');
    if (
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      !/^\/[a-z0-9_]+_(test|e2e)$/i.test(url.pathname)
    ) {
      throw new Error(
        'E2E_DATABASE_URL must point to an isolated local *_test or *_e2e database',
      );
    }
    process.env.DATABASE_URL = url.toString();
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
    db = moduleRef.get<PrismaService>(PrismaService);

    const slug = `audit-${randomUUID()}`;
    const salon = await db.salon.create({
      data: { slug, name: 'Audit fixture' },
    });
    salonId = salon.id;
    salonIds.push(salon.id);
    const otherSalon = await db.salon.create({
      data: { slug: `audit-${randomUUID()}`, name: 'Other fixture' },
    });
    salonIds.push(otherSalon.id);
    owner = await createStaff(salonId, SalonRole.OWNER);
    otherOwner = await createStaff(otherSalon.id, SalonRole.OWNER);
    const masterStaff = await createStaff(salonId, SalonRole.MASTER);
    master = masterStaff;
    masterId = masterStaff.membershipId;
    const service = await db.service.create({
      data: { salonId, name: 'Fixture service', price: 1200 },
    });
    serviceId = service.id;
    await db.bookingWindow.create({
      data: { salonId, masterId, date, startTime: '09:00', endTime: '18:00' },
    });
  }, 30_000);

  afterAll(async () => {
    try {
      if (db) {
        await db.salon.deleteMany({ where: { id: { in: salonIds } } });
        await db.user.deleteMany({ where: { id: { in: userIds } } });
      }
    } finally {
      await app?.close();
    }
  });

  it('records creation and transitions with an actor; confines history and audit to the owner', async () => {
    if (!app) throw new Error('Nest fixture missing');
    const http = request(app.getHttpServer());
    await http
      .post('/salons/current/booking-windows')
      .auth(owner.token, { type: 'bearer' })
      .send({ date, masterId, startTime: '17:30', endTime: '18:30' })
      .expect(409);
    const created = await http
      .post('/salons/current/bookings')
      .auth(owner.token, { type: 'bearer' })
      .send({
        clientName: 'Private fixture',
        clientPhone: '+79991234567',
        clientEmail: 'private@example.test',
        serviceId,
        masterId,
        date,
        startTime: '09:00',
      })
      .expect(201);
    const body = created.body as { id: string };
    const bookingUrl = `/salons/current/bookings/${body.id}`;
    const historyUrl = `${bookingUrl}/status-history`;
    const auditUrl = '/salons/current/audit-log';

    await http
      .patch(bookingUrl)
      .auth(owner.token, { type: 'bearer' })
      .send({ status: 'COMPLETED' })
      .expect(400);
    await http
      .patch(bookingUrl)
      .auth(master.token, { type: 'bearer' })
      .send({ status: 'CONFIRMED' })
      .expect(200);
    await http
      .patch(bookingUrl)
      .auth(owner.token, { type: 'bearer' })
      .send({ date, startTime: '10:00' })
      .expect(200);
    await http
      .patch(bookingUrl)
      .auth(owner.token, { type: 'bearer' })
      .send({ status: 'COMPLETED' })
      .expect(200);
    await http
      .patch(bookingUrl)
      .auth(owner.token, { type: 'bearer' })
      .send({ status: 'CANCELLED' })
      .expect(400);
    const clientUrl = '/salons/current/clients/%2B79991234567';
    await http
      .patch(clientUrl)
      .auth(owner.token, { type: 'bearer' })
      .send({ notes: 'Private note fixture' })
      .expect(200);
    await http
      .get(clientUrl)
      .auth(master.token, { type: 'bearer' })
      .expect(200);
    await http.get(historyUrl).expect(401);
    await http
      .get(historyUrl)
      .auth(master.token, { type: 'bearer' })
      .expect(403);
    await http
      .get(historyUrl)
      .auth(otherOwner.token, { type: 'bearer' })
      .expect(404);
    const history = await http
      .get(historyUrl)
      .auth(owner.token, { type: 'bearer' })
      .expect(200);
    expect(history.body).toEqual([
      expect.objectContaining({
        fromStatus: null,
        toStatus: 'CREATED',
        changedByUserId: owner.userId,
      }),
      expect.objectContaining({
        fromStatus: 'CREATED',
        toStatus: 'CONFIRMED',
        changedByUserId: master.userId,
      }),
      expect.objectContaining({
        fromStatus: 'CONFIRMED',
        toStatus: 'COMPLETED',
        changedByUserId: owner.userId,
      }),
    ]);
    await http.get(auditUrl).auth(master.token, { type: 'bearer' }).expect(403);
    const otherAudit = await http
      .get(auditUrl)
      .auth(otherOwner.token, { type: 'bearer' })
      .expect(200);
    expect(otherAudit.body).toEqual([]);
    const audit = await http
      .get(auditUrl)
      .auth(owner.token, { type: 'bearer' })
      .expect(200);
    const events = audit.body as Array<{
      action: string;
      targetId: string | null;
    }>;
    expect(
      events
        .filter((event) => event.targetId === body.id)
        .map((event) => event.action)
        .sort(),
    ).toEqual([
      'BOOKING_CREATED',
      'BOOKING_RESCHEDULED',
      'BOOKING_STATUS_CHANGED',
      'BOOKING_STATUS_CHANGED',
    ]);
    expect(events.map((event) => event.action)).toEqual(
      expect.arrayContaining(['CLIENT_NOTES_UPDATED', 'CLIENT_NOTES_READ']),
    );
    expect(JSON.stringify([...events, history.body])).not.toMatch(
      /Private (?:note )?fixture|private@example.test|79991234567/,
    );
  });
});
