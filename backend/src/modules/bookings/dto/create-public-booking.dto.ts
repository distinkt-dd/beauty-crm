import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { normalizePhone } from '../../auth/dto/registration-user.dto.js';

const PHONE_FORMAT = /^\+7\d{10}$/;
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreatePublicBookingDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Имя клиента должно быть строкой!' })
  @MinLength(1, { message: 'Укажите имя клиента!' })
  @MaxLength(150, {
    message: 'Имя клиента не должно быть длиннее 150 символов!',
  })
  clientName: string;

  @Transform(({ value }) => normalizePhone(value))
  @IsString({ message: 'Телефон клиента должен быть строкой!' })
  @Matches(PHONE_FORMAT, {
    message: 'Телефон должен быть указан в формате +7XXXXXXXXXX!',
  })
  clientPhone: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() || null : value,
  )
  @IsEmail({}, { message: 'Email должен быть корректным email адресом!' })
  @MaxLength(100, {
    message: 'Email не должен быть длиннее 100 символов!',
  })
  clientEmail?: string | null;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Услуга должна быть строкой!' })
  @IsNotEmpty({ message: 'Выберите услугу!' })
  serviceId: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Мастер должен быть строкой!' })
  @IsNotEmpty({ message: 'Выберите мастера!' })
  masterId: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Дата записи должна быть строкой!' })
  @Matches(DATE_FORMAT, {
    message: 'Дата записи должна быть в формате YYYY-MM-DD!',
  })
  date: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Время записи должно быть строкой!' })
  @Matches(TIME_FORMAT, {
    message: 'Время записи должно быть в формате HH:mm!',
  })
  startTime: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsString({ message: 'Пожелания должны быть строкой!' })
  @MaxLength(1000, {
    message: 'Пожелания не могут быть длиннее 1000 символов!',
  })
  wishes?: string | null;
}
