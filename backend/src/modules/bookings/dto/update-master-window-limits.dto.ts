import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

function toNullableInteger(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' ? null : Number(trimmed);
  }
  return value;
}

export class UpdateMasterWindowLimitsDto {
  @IsOptional()
  @Transform(({ value }) => toNullableInteger(value))
  @IsInt({
    message: 'Минимальное количество окон должно быть целым числом или пустым!',
  })
  @Min(0, { message: 'Минимальное количество окон не может быть отрицательным!' })
  @Max(1000, {
    message: 'Минимальное количество окон не может превышать 1000!',
  })
  minWindowsPerMonth?: number | null;

  @IsOptional()
  @Transform(({ value }) => toNullableInteger(value))
  @IsInt({
    message: 'Максимальное количество окон должно быть целым числом или пустым!',
  })
  @Min(0, { message: 'Максимальное количество окон не может быть отрицательным!' })
  @Max(1000, {
    message: 'Максимальное количество окон не может превышать 1000!',
  })
  maxWindowsPerMonth?: number | null;
}
