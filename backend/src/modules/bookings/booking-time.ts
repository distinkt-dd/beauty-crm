export const MIN_BOOKING_STEP_MINUTES = 5;
export const MAX_BOOKING_STEP_MINUTES = 240;

export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function isTimeAlignedToStep(
  value: string,
  stepMinutes: number,
): boolean {
  return timeToMinutes(value) % stepMinutes === 0;
}

function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toLocalTimeString(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function isDateTimeInPast(
  date: string,
  time: string,
  now = new Date(),
): boolean {
  const today = toLocalDateString(now);
  if (date !== today) {
    return date < today;
  }
  return time < toLocalTimeString(now);
}
