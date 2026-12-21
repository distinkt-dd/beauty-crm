import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class AcceptInvitationDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Имя должно быть строкой!' })
  @MinLength(2, { message: 'Имя должно содержать минимум 2 символа!' })
  @MaxLength(100, { message: 'Имя не должно быть длиннее 100 символов!' })
  name?: string;
}
