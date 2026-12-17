import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const PHONE_ALLOWED_CHARS = /^\+?[\d\s()-]+$/;
const PHONE_FORMAT = /^\+7\d{10}$/;
const EMAIL_ASCII_FORMAT =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

export function normalizePhone(value: unknown): unknown {
  if (typeof value !== 'string') return value;

  const trimmed = value.trim();
  if (!PHONE_ALLOWED_CHARS.test(trimmed)) return trimmed;

  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `7${digits}`;
  }

  return `+${digits}`;
}

export class RegistrationUserDto {
  // Email приводим к одному виду до проверок: `Dmitry@Example.COM ` и
  // `dmitry@example.com` — один и тот же адрес, и в PostgreSQL уникальный
  // индекс регистрозависимый, поэтому без нормализации получилось бы два аккаунта.
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'Email должен быть строкой!' })
  @IsEmail({}, { message: 'Email должен быть валидным email адресом!' })
  @Matches(EMAIL_ASCII_FORMAT, {
    message: 'Email должен содержать только латинские буквы и цифры!',
  })
  @MaxLength(64, { message: 'Email не может быть больше 64 символов!' })
  email: string;

  // Телефон храним в одном формате +7XXXXXXXXXX, чтобы один и тот же номер,
  // введённый как `8 (999) 123-45-67` или `+7 999 123 45 67`, был одним значением.
  @Transform(({ value }) => normalizePhone(value))
  @IsString({ message: 'Телефон должен быть строкой!' })
  @Matches(PHONE_FORMAT, {
    message: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
  })
  phone: string;

  @MinLength(8, { message: 'Минимальная длина пароля - 8 символов!' })
  @MaxLength(32, { message: 'Максимальная длина пароля - 32 символа!' })
  @IsString({ message: 'Пароль должен быть строкой!' })
  password: string;
}
