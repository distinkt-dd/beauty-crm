import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateSalonDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Название салона должно быть строкой!' })
  @MinLength(2, {
    message: 'Название салона должно содержать минимум 2 символа!',
  })
  @MaxLength(100, {
    message: 'Название салона не может быть больше 100 символов!',
  })
  name: string;
}
