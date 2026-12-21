import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateClientNoteDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsString({ message: 'Заметка должна быть строкой!' })
  @MaxLength(2000, {
    message: 'Заметка не может быть длиннее 2000 символов!',
  })
  notes?: string | null;
}
