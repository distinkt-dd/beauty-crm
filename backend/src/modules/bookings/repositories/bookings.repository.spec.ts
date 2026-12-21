import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { BookingsRepository } from './bookings.repository.js';

describe('booking window predicates', () => {
  function createRepository() {
    const findFirst = vi.fn().mockResolvedValue(null);
    const prisma = { bookingWindow: { findFirst } } as unknown as PrismaService;
    return { repository: new BookingsRepository(prisma), findFirst };
  }

  it('finds any intersection with a configured window, not just containment', async () => {
    const { repository, findFirst } = createRepository();
    await repository.findOverlappingBookingWindow('master', '2099-12-19', '10:00', '11:30');
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        masterId: 'master',
        date: '2099-12-19',
        startTime: { lt: '11:30' },
        endTime: { gt: '10:00' },
      },
      select: { id: true },
    });
  });

  it('requires the full booking interval to fit when choosing a slot', async () => {
    const { repository, findFirst } = createRepository();
    await repository.findBookingWindowForTime('master', '2099-12-19', '10:00', '11:30');
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        masterId: 'master',
        date: '2099-12-19',
        startTime: { lte: '10:00' },
        endTime: { gte: '11:30' },
      },
      select: { id: true },
    });
  });
});
