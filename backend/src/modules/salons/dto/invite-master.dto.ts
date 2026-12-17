import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const EMAIL_ASCII_FORMAT =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

export class InviteMasterDto {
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
}
