import type { Prisma } from '../../generated/prisma/client.js';
import { assertCanCreateBooking, nextBillingMonth, renewalAvailable, subscriptionActive } from './billing-policy.js';
import { YooKassaClient } from './yookassa.client.js';

const date = (value: string) => new Date(value);

describe('module billing', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('uses a calendar month, clamping the last day and preserving time', () => {
    expect(nextBillingMonth(date('2028-01-31T12:15:00Z')).toISOString()).toBe('2028-02-29T12:15:00.000Z');
    expect(nextBillingMonth(date('2027-01-31T12:15:00Z')).toISOString()).toBe('2027-02-28T12:15:00.000Z');
    const end = date('2027-03-08T12:00:00Z');
    expect(renewalAvailable(end, date('2027-03-01T12:00:00Z'))).toBe(true);
    expect(renewalAvailable(end, date('2027-03-01T11:59:59Z'))).toBe(false);
    expect(subscriptionActive(end, end)).toBe(false);
  });

  it('leaves pilot access alone when off and blocks new creation without active access when on', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const tx = { moduleSubscription: { findUnique } } as unknown as Prisma.TransactionClient;
    vi.stubEnv('BOOKING_BILLING_ENABLED', 'false');
    await expect(assertCanCreateBooking(tx, 'salon')).resolves.toBeUndefined();
    expect(findUnique).not.toHaveBeenCalled();
    vi.stubEnv('BOOKING_BILLING_ENABLED', 'true');
    await expect(assertCanCreateBooking(tx, 'salon')).rejects.toMatchObject({ status: 403 });
    findUnique.mockResolvedValue({ activeUntil: new Date(Date.now() + 60_000) });
    await expect(assertCanCreateBooking(tx, 'salon')).resolves.toBeUndefined();
  });

  it('sends an idempotent test checkout without saving the card and rejects a live payment', async () => {
    vi.stubEnv('YOOKASSA_TEST_SHOP_ID', '100500');
    vi.stubEnv('YOOKASSA_TEST_SECRET_KEY', 'test_example-only');
    vi.stubEnv('BILLING_PUBLIC_APP_URL', 'http://localhost:3000');
    const payment = { id: '316bc89f-64af-4b13-849c-c32af93bf110', test: true, recipient: { account_id: '100500' } };
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(Response.json(payment))
      .mockResolvedValueOnce(Response.json({ ...payment, test: false }));
    vi.stubGlobal('fetch', fetch);
    const client = new YooKassaClient();
    await expect(client.create('local-payment', 999)).resolves.toMatchObject({ test: true });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://api.yookassa.ru/v3/payments');
    expect(new Headers(init?.headers).get('Idempotence-Key')).toBe('local-payment');
    const sent = JSON.parse(typeof init?.body === 'string' ? init.body : '') as Record<string, unknown>;
    expect(sent).toMatchObject({
      amount: { value: '999.00', currency: 'RUB' },
      confirmation: { return_url: 'http://localhost:3000/dashboard/modules' },
    });
    expect(sent).not.toHaveProperty('save_payment_method');
    await expect(client.read(payment.id)).rejects.toMatchObject({ status: 502 });
    vi.stubEnv('YOOKASSA_TEST_SECRET_KEY', 'live_example-only');
    expect(client.ready()).toBe(false);
  });
});
