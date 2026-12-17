import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ConnectModuleDto {
  @IsString({ message: 'Идентификатор модуля должен быть строкой!' })
  @IsNotEmpty({ message: 'Идентификатор модуля обязателен!' })
  moduleId: string;

  @IsOptional()
  @IsString({
    message: 'Идентификатор родительского модуля должен быть строкой!',
  })
  @IsNotEmpty({
    message: 'Идентификатор родительского модуля не может быть пустым!',
  })
  parentModuleId?: string;
}
