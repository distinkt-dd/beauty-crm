import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

export class JoinSalonDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'ID салона должен быть строкой!' })
  @IsNotEmpty({ message: 'Укажите ID салона!' })
  salonId: string;
}
