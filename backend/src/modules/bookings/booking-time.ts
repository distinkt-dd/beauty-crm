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
