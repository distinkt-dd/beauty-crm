export const MIN_BOOKING_STEP_MINUTES = 5;
export const MAX_BOOKING_STEP_MINUTES = 240;
export const DEFAULT_SALON_TIMEZONE = 'Asia/Yekaterinburg';

const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timezone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timezone);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  if (formatters.size >= 64) formatters.clear();
  formatters.set(timezone, formatter);
  return formatter;
}

export function normalizeSalonTimezone(value: string): string | null {
  const timezone = value.trim();
  if (timezone !== 'UTC' && !/^[a-zA-Z_+-]+(?:\/[a-zA-Z0-9_+-]+)+$/.test(timezone)) {
    return null;
  }
  try {
    return getFormatter(timezone).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export function getSalonDateTime(
  now: Date,
  timezone = DEFAULT_SALON_TIMEZONE,
): { date: string; time: string } {
  const parts = getFormatter(timezone).formatToParts(now);
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${fields.year}-${fields.month}-${fields.day}`,
    time: `${fields.hour}:${fields.minute}`,
  };
}

export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function isTimeAlignedToStep(
  value: string,
  stepMinutes: number,
): boolean {
  return timeToMinutes(value) % stepMinutes === 0;
}

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

// A repeated wall-clock minute denotes its first occurrence. A skipped
// minute (spring time change) has no real instant and cannot be booked.
function wallTimeToInstant(
  date: string,
  time: string,
  timezone: string,
): number | undefined {
  const utc = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(utc)) return undefined;
  const candidates = new Set<number>();
  for (const reference of [utc - DAY_MS, utc, utc + DAY_MS]) {
    const local = getSalonDateTime(new Date(reference), timezone);
    const offset = Date.parse(`${local.date}T${local.time}:00Z`) - reference;
    const candidate = utc - offset;
    const actual = getSalonDateTime(new Date(candidate), timezone);
    if (actual.date === date && actual.time === time) candidates.add(candidate);
  }
  return [...candidates].sort((a, b) => a - b)[0];
}

export function isDateTimeInPast(
  date: string,
  time: string,
  timezone: string,
  now = new Date(),
): boolean {
  const instant = wallTimeToInstant(date, time, timezone);
  return instant === undefined || instant < now.getTime();
}

export function isContinuousSalonInterval(
  date: string,
  startTime: string,
  endTime: string,
  timezone: string,
): boolean {
  const start = wallTimeToInstant(date, startTime, timezone);
  const end = wallTimeToInstant(date, endTime, timezone);
  return (
    start !== undefined &&
    end !== undefined &&
    end - start === (timeToMinutes(endTime) - timeToMinutes(startTime)) * MINUTE_MS
  );
}
