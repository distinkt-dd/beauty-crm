import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { normalizePhone } from '../../auth/dto/registration-user.dto.js';

const PHONE_FORMAT = /^\+7\d{10}$/;

export class UpdateMasterDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Имя должно быть строкой!' })
  @MinLength(2, { message: 'Имя должно содержать минимум 2 символа!' })
  @MaxLength(100, { message: 'Имя не может быть больше 100 символов!' })
  name?: string;

  @IsOptional()
  @Transform(({ value }) => normalizePhone(value))
  @IsString({ message: 'Телефон должен быть строкой!' })
  @Matches(PHONE_FORMAT, {
    message: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
  })
  phone?: string;
}
