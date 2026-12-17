import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Имя должно быть строкой!' })
  @MinLength(2, { message: 'Имя должно содержать минимум 2 символа!' })
  @MaxLength(100, { message: 'Имя не может быть больше 100 символов!' })
  name: string;
}
