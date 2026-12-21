import 'reflect-metadata';
import { randomInt, randomUUID } from 'node:crypto';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request, { type Response } from 'supertest';
import type { App } from 'supertest/types.js';

// Never fall back to DATABASE_URL: it is often the developer's working DB.
const databaseUrl = process.env.E2E_DATABASE_URL;
if (databaseUrl) {
  const url = new URL(databaseUrl);
  const localHosts = ['localhost', '127.0.0.1', '[::1]'];
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !localHosts.includes(url.hostname) ||
    url.search !== '' ||
    !/^\/[a-z0-9_]+_(?:test|e2e)$/i.test(url.pathname)
  ) {
    throw new Error(
      'E2E_DATABASE_URL must use local PostgreSQL and a database ending in _test or _e2e.',
    );
  }
}

const describeDb = databaseUrl ? describe : describe.skip;
const suffix = randomUUID().slice(0, 8);
const basePhone = randomInt(1_000_000, 9_999_900);
const phone = (offset: number) => '+799' + (basePhone + offset).toString();
const password = 'Test-Only-Password-123!';
const salonApi = '/salons/current';

function success(response: Response, status: number): void {
  expect(response.status, JSON.stringify(response.body)).toBe(status);
}

describeDb('Beauty CRM MVP (isolated PostgreSQL)', () => {
  let app: INestApplication<App> | undefined;
  const api = () => {
    if (!app) throw new Error('E2E app is not initialized');
    return request(app.getHttpServer());
  };

  beforeAll(async () => {
    process.env.DATABASE_URL = databaseUrl;
    process.env.JWT_SECRET ??= 'test-only-jwt-secret-not-for-deploy';
    const { AppModule } = await import('../src/app.module.js');
    const testing = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = testing.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  }, 30_000);

  afterAll(async () => {
    await app?.close();
  });

  async function registerAndLogin(
    role: string,
    offset: number,
  ): Promise<string> {
    const email = role + '-' + suffix + '@example.test';
    const registered = await api()
      .post('/auth/register')
      .send({ email, phone: phone(offset), password });
    success(registered, 201);
    const loggedIn = await api().post('/auth/login').send({ email, password });
    success(loggedIn, 200);
    const cookies = loggedIn.get('Set-Cookie');
    const access = Array.isArray(cookies)
      ? cookies.find((cookie) => cookie.startsWith('access_token='))
      : undefined;
    expect(access).toBeDefined();
    expect(access).toContain('HttpOnly');
    return 'Bearer ' + access?.split(';')[0].slice('access_token='.length);
  }

  async function setupOwner(tag: string, offset: number) {
    const token = await registerAndLogin(tag, offset);
    const profile = await api()
      .post('/profile/setup')
      .set('Authorization', token)
      .send({
        name: 'Owner ' + tag,
        salonName: 'E2E ' + suffix + ' ' + tag,
        role: 'OWNER',
      });
    success(profile, 201);
    expect(profile.body.salon).toMatchObject({
      role: 'OWNER',
      id: expect.any(String),
      slug: expect.any(String),
    });
    return {
      token,
      id: profile.body.salon.id as string,
      slug: profile.body.salon.slug as string,
    };
  }

  async function setupMaster(
    owner: Awaited<ReturnType<typeof setupOwner>>,
    tag: string,
    offset: number,
  ) {
    const token = await registerAndLogin(tag, offset);
    const profile = await api()
      .post('/profile/setup')
      .set('Authorization', token)
      .send({
        name: 'Master ' + tag,
        role: 'MASTER',
        joinMode: 'REQUEST',
        salonId: owner.id,
      });
    success(profile, 201);
    expect(profile.body.joinRequest?.status).toBe('PENDING');
    const approved = await api()
      .post(
        salonApi + '/join-requests/' + profile.body.joinRequest.id + '/approve',
      )
      .set('Authorization', owner.token);
    success(approved, 204);
    const masters = await api()
      .get(salonApi + '/masters')
      .set('Authorization', owner.token);
    success(masters, 200);
    const matched = (
      masters.body as { id: string; user: { name: string } }[]
    ).find((master) => master.user.name === 'Master ' + tag);
    expect(matched).toBeDefined();
    return { token, id: matched!.id };
  }

  it('serves the base endpoint and rejects unauthenticated access to the cabinet', async () => {
    await api().get('/').expect(200).expect('Hello World!');
    await api()
      .get(salonApi + '/bookings')
      .expect(401);
  });

  it('onboards a salon, protects roles and salon boundaries, reserves a slot once, and exposes notes and analytics to its owners', async () => {
    const owner = await setupOwner('owner', 1);
    const outsider = await setupOwner('outsider', 2);
    const master = await setupMaster(owner, 'first', 3);
    const otherMaster = await setupMaster(owner, 'second', 4);
    await api()
      .get(salonApi + '/services')
      .set('Authorization', master.token)
      .expect(403);

    const catalog = await api().get('/modules');
    success(catalog, 200);
    const available = (catalog.body as { id: string; status: string }[]).find(
      (module) => module.status === 'AVAILABLE',
    );
    expect(available).toBeDefined();
    await api()
      .post('/modules/salons/' + owner.id)
      .set('Authorization', outsider.token)
      .send({ moduleId: available!.id })
      .expect(403);
    await api()
      .post('/modules/salons/' + owner.id)
      .set('Authorization', owner.token)
      .send({ moduleId: available!.id })
      .expect(201);

    const service = await api()
      .post(salonApi + '/services')
      .set('Authorization', owner.token)
      .send({ name: 'E2E service', price: 1800, durationMinutes: 90 });
    success(service, 201);

    const date = new Date(Date.now() + 3 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    await api()
      .post(salonApi + '/booking-windows')
      .set('Authorization', owner.token)
      .send({ masterId: master.id, date, startTime: '10:00', endTime: '14:00' })
      .expect(201);

    const publicPath = '/public/salons/' + owner.slug;
    const schedule = await api()
      .get(publicPath + '/schedule')
      .query({ masterId: master.id });
    success(schedule, 200);
    expect(schedule.body.windows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ date, startTime: '10:00' }),
      ]),
    );
    const input = {
      clientName: 'E2E client',
      clientPhone: phone(5),
      clientEmail: 'customer@example.test',
      serviceId: service.body.id as string,
      masterId: master.id,
      date,
      startTime: '10:00',
    };
    await api()
      .post(publicPath + '/bookings')
      .send({ ...input, date: '2000-01-01' })
      .expect(400);
    // The start fits the working window; the full 90-minute service does not.
    await api()
      .post(publicPath + '/bookings')
      .send({ ...input, startTime: '13:30' })
      .expect(409);
    // Distinct start times still overlap. The database must choose one winner.
    const results = await Promise.all([
      api()
        .post(publicPath + '/bookings')
        .send(input),
      api()
        .post(publicPath + '/bookings')
        .send({ ...input, clientPhone: phone(6), startTime: '10:30' }),
    ]);
    expect(
      results.map((result) => result.status).sort((a, b) => a - b),
    ).toEqual([201, 409]);

    const ownerList = await api()
      .get(salonApi + '/bookings')
      .set('Authorization', owner.token);
    success(ownerList, 200);
    expect(ownerList.body).toHaveLength(1);
    const winner = ownerList.body[0] as {
      id: string;
      clientPhone: string;
      status: string;
    };
    expect(winner.status).toBe('CREATED');
    const masterList = await api()
      .get(salonApi + '/bookings')
      .set('Authorization', master.token);
    success(masterList, 200);
    expect(masterList.body).toEqual([
      expect.objectContaining({ id: winner.id }),
    ]);
    for (const token of [otherMaster.token, outsider.token]) {
      const invisible = await api()
        .get(salonApi + '/bookings')
        .set('Authorization', token);
      success(invisible, 200);
      expect(invisible.body).toEqual([]);
      const denied = await api()
        .patch(salonApi + '/bookings/' + winner.id)
        .set('Authorization', token)
        .send({ status: 'CONFIRMED' });
      expect([403, 404]).toContain(denied.status);
    }
    await api()
      .patch(salonApi + '/bookings/' + winner.id)
      .set('Authorization', master.token)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    const card =
      salonApi + '/clients/' + encodeURIComponent(winner.clientPhone);
    await api()
      .patch(card)
      .set('Authorization', owner.token)
      .send({ notes: 'E2E note' })
      .expect(200);
    const ownClient = await api().get(card).set('Authorization', master.token);
    success(ownClient, 200);
    expect(ownClient.body).toMatchObject({
      notes: 'E2E note',
      clientPhone: winner.clientPhone,
    });
    await api().get(card).set('Authorization', outsider.token).expect(404);
    const statistics = await api()
      .get(salonApi + '/analytics')
      .query({ period: 'all' })
      .set('Authorization', owner.token);
    success(statistics, 200);
    expect(statistics.body.summary.totalBookings).toBe(1);
  }, 30_000);
});
