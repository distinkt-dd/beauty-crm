import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateServiceDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Название услуги должно быть строкой!' })
  @MinLength(1, { message: 'Укажите название услуги!' })
  @MaxLength(150, {
    message: 'Название услуги не может быть больше 150 символов!',
  })
  name?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Описание услуги должно быть строкой!' })
  @MaxLength(2000, {
    message: 'Описание услуги не может быть больше 2000 символов!',
  })
  description?: string | null;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== ''
      ? Number(value)
      : value,
  )
  @IsInt({ message: 'Цена должна быть целым числом!' })
  @Min(0, { message: 'Цена не может быть отрицательной!' })
  @Max(100000000, { message: 'Цена не может превышать 100 000 000!' })
  price?: number;
}
