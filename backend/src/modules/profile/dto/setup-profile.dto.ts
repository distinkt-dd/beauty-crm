import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { SalonRole } from '../../../generated/prisma/client.js';

export const MASTER_JOIN_MODES = ['REQUEST', 'INVITATION'] as const;
export type TMasterJoinMode = (typeof MASTER_JOIN_MODES)[number];

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class SetupProfileDto {
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Имя должно быть строкой!' })
  @MinLength(2, { message: 'Имя должно содержать минимум 2 символа!' })
  @MaxLength(100, { message: 'Имя не может быть больше 100 символов!' })
  name: string;

  @IsEnum(SalonRole, { message: 'Роль должна быть OWNER или MASTER!' })
  role: SalonRole;

  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'Название салона должно быть строкой!' })
  @MinLength(2, {
    message: 'Название салона должно содержать минимум 2 символа!',
  })
  @MaxLength(100, {
    message: 'Название салона не может быть больше 100 символов!',
  })
  salonName?: string;

  @IsOptional()
  @IsIn(MASTER_JOIN_MODES, {
    message: 'Выберите способ вступления в салон!',
  })
  joinMode?: TMasterJoinMode;

  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString({ message: 'ID салона должен быть строкой!' })
  @IsNotEmpty({ message: 'Укажите ID салона!' })
  salonId?: string;
}
