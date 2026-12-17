import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const EMAIL_ASCII_FORMAT =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

export class LoginUserDto {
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

  @MinLength(8, { message: 'Минимальная длина пароля - 8 символов!' })
  @MaxLength(32, { message: 'Максимальная длина пароля - 32 символа!' })
  @IsString({ message: 'Пароль должен быть строкой!' })
  password: string;
}
