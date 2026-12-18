import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateBookingWindowDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Мастер должен быть строкой!' })
  @IsNotEmpty({ message: 'Выберите мастера!' })
  masterId?: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Дата окна должна быть строкой!' })
  @Matches(DATE_FORMAT, {
    message: 'Дата окна должна быть в формате YYYY-MM-DD!',
  })
  date: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Время начала должно быть строкой!' })
  @Matches(TIME_FORMAT, {
    message: 'Время начала должно быть в формате HH:mm!',
  })
  startTime: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Время окончания должно быть строкой!' })
  @Matches(TIME_FORMAT, {
    message: 'Время окончания должно быть в формате HH:mm!',
  })
  endTime: string;
}
