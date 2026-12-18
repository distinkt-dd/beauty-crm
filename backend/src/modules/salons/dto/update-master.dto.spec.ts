import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateMasterDto } from './update-master.dto.js';

describe('UpdateMasterDto', () => {
  const validateWith = (payload: Record<string, unknown>) =>
    validate(plainToInstance(UpdateMasterDto, payload));

  it('принимает корректные имя и телефон', async () => {
    await expect(
      validateWith({ name: 'Анна Петрова', phone: '+79991234567' }),
    ).resolves.toHaveLength(0);
  });

  it('разрешает передать только одно поле', async () => {
    await expect(validateWith({ name: 'Анна' })).resolves.toHaveLength(0);
    await expect(
      validateWith({ phone: '+79991234567' }),
    ).resolves.toHaveLength(0);
  });

  it.each([
    ['+7 (999) 123-45-67', '+79991234567'],
    ['8 (999) 123-45-67', '+79991234567'],
    ['9991234567', '+79991234567'],
    [' 7 999 123 45 67 ', '+79991234567'],
  ])('нормализует телефон %s в %s', async (raw, expected) => {
    const dto = plainToInstance(UpdateMasterDto, { phone: raw });

    expect(dto.phone).toBe(expected);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('отклоняет слишком короткое имя', async () => {
    const errors = await validateWith({ name: 'А' });

    expect(errors[0].property).toBe('name');
    expect(errors[0].constraints).toMatchObject({
      minLength: 'Имя должно содержать минимум 2 символа!',
    });
  });

  it('отклоняет слишком длинное имя', async () => {
    const errors = await validateWith({ name: 'А'.repeat(101) });

    expect(errors[0].property).toBe('name');
    expect(errors[0].constraints).toMatchObject({
      maxLength: 'Имя не может быть больше 100 символов!',
    });
  });

  it('отклоняет телефон неверного формата', async () => {
    const errors = await validateWith({ phone: '12345' });

    expect(errors[0].property).toBe('phone');
    expect(errors[0].constraints).toMatchObject({
      matches: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
    });
  });

  it('отклоняет телефон с буквами', async () => {
    const errors = await validateWith({ phone: '+7 (999) abc-45-67' });

    expect(errors[0].property).toBe('phone');
    expect(errors[0].constraints).toMatchObject({
      matches: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
    });
  });

  it('отклоняет не-строковые значения', async () => {
    const errors = await validateWith({ name: 123, phone: 79991234567 });

    expect(errors.map((error) => error.property).sort()).toEqual([
      'name',
      'phone',
    ]);
  });
});
