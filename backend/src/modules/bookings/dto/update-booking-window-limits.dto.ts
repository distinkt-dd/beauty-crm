import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import {
  MAX_BOOKING_STEP_MINUTES,
  MIN_BOOKING_STEP_MINUTES,
} from '../booking-time.js';

function toInteger(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() !== '') {
    return Number(value);
  }
  return value;
}

export class UpdateBookingWindowLimitsDto {
  @Transform(({ value }) => toInteger(value))
  @IsInt({ message: 'Минимальное количество окон должно быть целым числом!' })
  @Min(0, { message: 'Минимальное количество окон не может быть отрицательным!' })
  @Max(1000, {
    message: 'Минимальное количество окон не может превышать 1000!',
  })
  minWindowsPerMonth: number;

  @Transform(({ value }) => toInteger(value))
  @IsInt({ message: 'Максимальное количество окон должно быть целым числом!' })
  @Min(0, { message: 'Максимальное количество окон не может быть отрицательным!' })
  @Max(1000, {
    message: 'Максимальное количество окон не может превышать 1000!',
  })
  maxWindowsPerMonth: number;

  @IsOptional()
  @Transform(({ value }) => toInteger(value))
  @IsInt({ message: 'Шаг записи должен быть целым числом!' })
  @Min(MIN_BOOKING_STEP_MINUTES, {
    message: `Шаг записи не может быть меньше ${MIN_BOOKING_STEP_MINUTES} минут!`,
  })
  @Max(MAX_BOOKING_STEP_MINUTES, {
    message: `Шаг записи не может превышать ${MAX_BOOKING_STEP_MINUTES} минут!`,
  })
  bookingStepMinutes?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(100)
  timezone?: string;
}
