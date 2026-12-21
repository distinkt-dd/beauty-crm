import type { Request, Response } from 'express';
import { requestAddress, RequestRateBuckets } from './request-rate.js';

const address = (ip: string) => requestAddress({ ip, socket: {} } as Request);

describe('request address', () => {
  it('uses the trusted Express address and groups IPv6 by subnet', () => {
    expect(address('192.0.2.1')).toBe(address('::ffff:c000:201'));
    expect(address('2001:DB8:0:1:0:0:0:1')).toBe(address('2001:db8:0:1::2'));
    expect(address('2001:db8:0:1::2')).not.toBe(address('2001:db8:0:2::2'));
    expect(
      requestAddress({ socket: { remoteAddress: '192.0.2.1' } } as Request),
    ).toBe('192.0.2.1');
  });
});

describe('request rate buckets', () => {
  const limit = { requests: 2, windowMs: 60_000 };
  const makeResponse = () => ({ setHeader: vi.fn() });
  it('rejects with the remaining wait, then resets and keeps keys independent', () => {
    const store = new RequestRateBuckets();
    const res = makeResponse();
    const response = res as unknown as Response;
    store.consume('a', limit, response, 0);
    store.consume('a', limit, response, 59_000);
    store.consume('b', limit, response, 59_000);
    expect(() => store.consume('a', limit, response, 59_001)).toThrow(
      expect.objectContaining({ status: 429 }),
    );
    expect(res.setHeader).toHaveBeenCalledWith('Retry-After', '1');
    store.consume('a', limit, response, 60_000);
  });

  it('bounds new entries and frees expired capacity on the next sweep', () => {
    const store = new RequestRateBuckets(1);
    const res = makeResponse() as unknown as Response;
    store.consume('a', limit, res, 0);
    expect(() => store.consume('b', limit, res, 1)).toThrow(
      expect.objectContaining({ status: 429 }),
    );
    store.consume('b', limit, res, 60_000);
  });
});
