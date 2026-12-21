import { describe, expect, it } from 'vitest';
import {
  getSalonDateTime,
  isContinuousSalonInterval,
  isDateTimeInPast,
  normalizeSalonTimezone,
} from './booking-time.js';

describe('salon wall clock', () => {
  it('uses the salon day and time, independently of server time', () => {
    const now = new Date('2026-12-20T20:29:30Z');
    expect(getSalonDateTime(now, 'Asia/Yekaterinburg')).toEqual({
      date: '2026-12-21',
      time: '01:29',
    });
    expect(isDateTimeInPast('2026-12-20', '23:30', 'Asia/Yekaterinburg', now)).toBe(true);
    expect(isDateTimeInPast('2026-12-21', '01:29', 'Asia/Yekaterinburg', now)).toBe(true);
    expect(isDateTimeInPast('2026-12-21', '01:30', 'Asia/Yekaterinburg', now)).toBe(false);
  });

  it('rejects nonexistent spring time and intervals crossing the clock change', () => {
    const zone = 'Europe/Berlin';
    const now = new Date('2026-03-29T00:00:00Z');
    expect(isDateTimeInPast('2026-03-29', '02:30', zone, now)).toBe(true);
    expect(isContinuousSalonInterval('2026-03-29', '01:30', '03:30', zone)).toBe(false);
    expect(isContinuousSalonInterval('2026-03-29', '03:30', '04:30', zone)).toBe(true);
  });

  it('uses the first occurrence of an autumn repeated time', () => {
    const zone = 'Europe/Berlin';
    const now = new Date('2026-10-25T00:45:00Z');
    expect(isDateTimeInPast('2026-10-25', '02:30', zone, now)).toBe(true);
    expect(isContinuousSalonInterval('2026-10-25', '02:30', '03:30', zone)).toBe(false);
  });

  it('rejects a fixed offset or invalid IANA id', () => {
    expect(normalizeSalonTimezone(' UTC ')).toBe('UTC');
    expect(normalizeSalonTimezone('Europe/Berlin')).toBe('Europe/Berlin');
    expect(normalizeSalonTimezone('+05:00')).toBeNull();
    expect(normalizeSalonTimezone('Asia/Unknown')).toBeNull();
  });
});
