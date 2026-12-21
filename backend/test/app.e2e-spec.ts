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
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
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
      .set('X-Forwarded-For', '192.0.2.' + offset)
      .send({ email, phone: phone(offset), password });
    success(registered, 201);
    const loggedIn = await api().post('/auth/login').set('X-Forwarded-For', '192.0.2.' + offset).send({ email, password });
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
  it('settles a test subscription once and blocks only new bookings after expiry', async () => {
    const { YooKassaClient } = await import('../src/modules/billing/yookassa.client.js');
    const { PrismaService } = await import('../src/prisma/prisma.service.js');
    const provider = app!.get(YooKassaClient);
    const db = app!.get(PrismaService);
    const owner = await setupOwner('billing-owner', 20);
    const outside = await setupOwner('billing-outside', 21);
    const master = await setupMaster(owner, 'billing-master', 22);
    const providerId = randomUUID();
    let localId = '';
    let successful = false;
    let wrongAmount = false;
    const remote = () => ({
      id: providerId,
      test: true,
      paid: successful,
      status: successful ? 'succeeded' : 'pending',
      amount: { value: wrongAmount ? '1.00' : '999.00', currency: 'RUB' },
      metadata: { billingPaymentId: localId },
      confirmation: { confirmation_url: 'https://yoomoney.ru/test-checkout' },
    });
    vi.stubEnv('BOOKING_BILLING_ENABLED', 'true');
    const ready = vi.spyOn(provider, 'ready').mockReturnValue(true);
    const create = vi.spyOn(provider, 'create').mockImplementation(async (id, price) => {
      expect(price).toBe(999);
      localId = id;
      return remote();
    });
    const read = vi.spyOn(provider, 'read').mockImplementation(async () => remote());
    const endpoint = salonApi + '/billing';
    const hook = '/billing/yookassa/webhook';
    const key = { salonId_moduleCode: { salonId: owner.id, moduleCode: 'BOOKINGS' } };
    try {
      const service = await api().post(salonApi + '/services').set('Authorization', owner.token)
        .send({ name: 'Paid module service', price: 1800, durationMinutes: 30 }).expect(201);
      const date = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
      await api().post(salonApi + '/booking-windows').set('Authorization', owner.token)
        .send({ masterId: master.id, date, startTime: '10:00', endTime: '14:00' }).expect(201);
      const input = {
        clientName: 'Billing customer', clientPhone: phone(23), serviceId: service.body.id as string,
        masterId: master.id, date, startTime: '10:00',
      };
      const publicPath = '/public/salons/' + owner.slug;
      expect((await api().get(publicPath).expect(200)).body.canCreateBookings).toBe(false);
      await api().post(publicPath + '/bookings').send(input).expect(403);
      await api().post(salonApi + '/bookings').set('Authorization', owner.token).send(input).expect(403);
      await api().get(endpoint).set('Authorization', master.token).expect(403);
      expect((await api().get(endpoint).set('Authorization', owner.token).expect(200)).body)
        .toMatchObject({ priceRub: 999, promoRemaining: 30, canCreateBookings: false });
      const checkout = await api().post(endpoint + '/checkout').set('Authorization', owner.token).send({ priceRub: 1 }).expect(200);
      expect(checkout.body).toEqual({ paymentId: localId, confirmationUrl: 'https://yoomoney.ru/test-checkout' });
      await api().post(endpoint + '/checkout').set('Authorization', owner.token).send({}).expect(200);
      expect(create).toHaveBeenCalledTimes(1);
      const refresh = endpoint + '/payments/' + localId + '/refresh';
      await api().post(refresh).set('Authorization', outside.token).send({}).expect(404);
      // A reported success cannot grant entitlement while the actual provider says pending.
      await api().post(hook).send({ type: 'notification', event: 'payment.succeeded', object: { id: providerId } }).expect(503);
      expect(await db.moduleSubscription.findUnique({ where: key })).toBeNull();
      successful = true;
      wrongAmount = true;
      await api().post(refresh).set('Authorization', owner.token).send({}).expect(502);
      expect(await db.moduleSubscription.findUnique({ where: key })).toBeNull();
      wrongAmount = false;
      const event = { type: 'notification', event: 'payment.succeeded', object: { id: providerId } };
      const settlement = await Promise.all([
        api().post(hook).send(event),
        api().post(refresh).set('Authorization', owner.token).send({}),
      ]);
      for (const response of settlement) success(response, 200);
      const entitlement = await db.moduleSubscription.findUniqueOrThrow({ where: key });
      await api().post(hook).send(event).expect(200);
      expect(await db.moduleSubscription.findUniqueOrThrow({ where: key })).toEqual(entitlement);
      expect((await api().get(endpoint).set('Authorization', owner.token).expect(200)).body)
        .toMatchObject({ canCreateBookings: true, priceRub: 999, promoRemaining: 29, pendingPaymentId: null });
      expect((await api().get(publicPath).expect(200)).body.canCreateBookings).toBe(true);
      const booked = await api().post(publicPath + '/bookings').send(input).expect(201);
      await api().post(salonApi + '/bookings').set('Authorization', owner.token)
        .send({ ...input, startTime: '11:00' }).expect(201);
      await db.moduleSubscription.update({ where: key, data: { activeUntil: new Date(0) } });
      await api().post(publicPath + '/bookings').send({ ...input, startTime: '12:00' }).expect(403);
      await api().post(salonApi + '/bookings').set('Authorization', owner.token)
        .send({ ...input, startTime: '12:00' }).expect(403);
      await api().patch(salonApi + '/bookings/' + booked.body.id).set('Authorization', owner.token)
        .send({ status: 'CONFIRMED' }).expect(200);
      await api().get(publicPath + '/bookings/' + booked.body.id)
        .set('Authorization', 'Bearer ' + String(booked.body.accessCode).split('.')[1]).expect(200);
      await api().patch(publicPath + '/bookings/' + booked.body.id)
        .set('Authorization', 'Bearer ' + String(booked.body.accessCode).split('.')[1]).send({ startTime: '12:00', date }).expect(200);
    } finally {
      ready.mockRestore();
      create.mockRestore();
      read.mockRestore();
      vi.unstubAllEnvs();
      await db.billingPayment.deleteMany({ where: { salonId: owner.id } });
      await db.billingPromo.deleteMany({ where: { salonId: owner.id } });
      await db.moduleSubscription.deleteMany({ where: { salonId: owner.id } });
    }
  }, 30_000);

  it('reserves the 30th promo place once, releases it on cancellation, then quotes regular pricing', async () => {
    const { YooKassaClient } = await import('../src/modules/billing/yookassa.client.js');
    const { PrismaService } = await import('../src/prisma/prisma.service.js');
    const provider = app!.get(YooKassaClient);
    const db = app!.get(PrismaService);
    const first = await setupOwner('quota-first', 30);
    const second = await setupOwner('quota-second', 31);
    const last = await setupOwner('quota-last', 32);
    const paidSalonIds = Array.from({ length: 29 }, () => randomUUID());
    const allIds = [...paidSalonIds, first.id, second.id, last.id];
    const records = new Map<string, {
      id: string; test: boolean; paid: boolean; status: string;
      amount: { value: string; currency: string }; metadata: { billingPaymentId: string };
    }>();
    vi.stubEnv('BOOKING_BILLING_ENABLED', 'true');
    const ready = vi.spyOn(provider, 'ready').mockReturnValue(true);
    const create = vi.spyOn(provider, 'create').mockImplementation(async (billingPaymentId, price) => {
      const payment = {
        id: randomUUID(), test: true, paid: false, status: 'pending',
        amount: { value: price.toFixed(2), currency: 'RUB' }, metadata: { billingPaymentId },
      };
      records.set(payment.id, payment);
      return payment;
    });
    const read = vi.spyOn(provider, 'read').mockImplementation(async id => records.get(id)!);
    const endpoint = salonApi + '/billing';
    try {
      await db.salon.createMany({ data: paidSalonIds.map(id => ({ id, name: 'Paid promo cohort', slug: id })) });
      await db.billingPromo.createMany({
        data: paidSalonIds.map((salonId, index) => ({ moduleCode: 'BOOKINGS', slot: index + 1, salonId, confirmed: true })),
      });
      const checkout = (token: string) => api().post(endpoint + '/checkout').set('Authorization', token).send({});
      const [a, b] = await Promise.all([checkout(first.token), checkout(second.token)]);
      expect([a.status, b.status].sort((x, y) => x - y)).toEqual([200, 409]);
      const winner = a.status === 200 ? first : second;
      const loser = a.status === 200 ? second : first;
      const win = a.status === 200 ? a : b;
      const reserved = Array.from(records.values())[0];
      expect(await db.billingPromo.count()).toBe(30);
      expect(reserved.amount.value).toBe('999.00');
      reserved.status = 'canceled';
      await api().post(endpoint + '/payments/' + win.body.paymentId + '/refresh')
        .set('Authorization', winner.token).send({}).expect(200).expect({ status: 'CANCELED' });
      expect(await db.billingPromo.count()).toBe(29);
      const again = await checkout(loser.token);
      success(again, 200);
      const final = Array.from(records.values())[1];
      expect(final.amount.value).toBe('999.00');
      final.status = 'succeeded';
      final.paid = true;
      await api().post(endpoint + '/payments/' + again.body.paymentId + '/refresh')
        .set('Authorization', loser.token).send({}).expect(200).expect({ status: 'SUCCEEDED' });
      const regular = await checkout(last.token);
      success(regular, 200);
      expect(Array.from(records.values())[2].amount.value).toBe('2999.00');
      expect(await db.billingPromo.count({ where: { confirmed: true } })).toBe(30);
    } finally {
      ready.mockRestore();
      create.mockRestore();
      read.mockRestore();
      vi.unstubAllEnvs();
      const scope = { salonId: { in: allIds } };
      await db.billingPayment.deleteMany({ where: scope });
      await db.billingPromo.deleteMany({ where: scope });
      await db.moduleSubscription.deleteMany({ where: scope });
      await db.salon.deleteMany({ where: { id: { in: paidSalonIds } } });
    }
  }, 30_000);

});
