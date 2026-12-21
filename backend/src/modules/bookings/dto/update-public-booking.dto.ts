import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { BookingStatus } from '../../../generated/prisma/client.js';
import { normalizePhone } from '../../auth/dto/registration-user.dto.js';

const PHONE_FORMAT = /^\+7\d{10}$/;
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/;

export class UpdatePublicBookingDto {
  @Transform(({ value }) => normalizePhone(value))
  @IsString({ message: 'Телефон клиента должен быть строкой!' })
  @Matches(PHONE_FORMAT, {
    message: 'Телефон должен быть указан в формате +7XXXXXXXXXX!',
  })
  clientPhone: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Мастер должен быть строкой!' })
  @IsNotEmpty({ message: 'Выберите мастера!' })
  masterId?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Дата записи должна быть строкой!' })
  @Matches(DATE_FORMAT, {
    message: 'Дата записи должна быть в формате YYYY-MM-DD!',
  })
  date?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Время записи должно быть строкой!' })
  @Matches(TIME_FORMAT, {
    message: 'Время записи должно быть в формате HH:mm!',
  })
  startTime?: string;

  @IsOptional()
  @IsIn([BookingStatus.CANCELLED], {
    message: 'Клиент может только отменить запись!',
  })
  status?: BookingStatus;
}
