import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LoginUserDto } from './login-user.dto.js';
import { RegistrationUserDto } from './registration-user.dto.js';

const VALID = {
  email: 'dmitry@example.com',
  password: 'password123',
};

const VALID_REGISTRATION = {
  ...VALID,
  phone: '+79991234567',
};

describe.each([
  [RegistrationUserDto, VALID_REGISTRATION, ['email', 'password', 'phone']],
  [LoginUserDto, VALID, ['email', 'password']],
])('%s', (DtoClass, valid, requiredFields) => {
  const validateWith = (payload: Record<string, unknown>) =>
    validate(plainToInstance(DtoClass, payload));

  it('принимает корректный email и пароль', async () => {
    await expect(validateWith(valid)).resolves.toHaveLength(0);
  });

  it('нормализует email: убирает пробелы по краям и приводит к нижнему регистру', async () => {
    const dto = plainToInstance(DtoClass, {
      ...valid,
      email: '  Dmitry@Example.COM ',
    });

    expect(dto.email).toBe('dmitry@example.com');
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('отклоняет email без символа @', async () => {
    const errors = await validateWith({
      ...valid,
      email: 'dmitry.example.com',
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('email');
    expect(errors[0].constraints).toMatchObject({
      isEmail: 'Email должен быть валидным email адресом!',
    });
  });

  it('отклоняет пароль короче 8 символов', async () => {
    const errors = await validateWith({ ...valid, password: '1234567' });

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('password');
    expect(errors[0].constraints).toMatchObject({
      minLength: 'Минимальная длина пароля - 8 символов!',
    });
  });

  it('отклоняет пароль длиннее 32 символов', async () => {
    const errors = await validateWith({
      ...valid,
      password: 'a'.repeat(33),
    });

    expect(errors[0].property).toBe('password');
    expect(errors[0].constraints).toMatchObject({
      maxLength: 'Максимальная длина пароля - 32 символа!',
    });
  });

  it('отклоняет пароль не-строку', async () => {
    const errors = await validateWith({ ...valid, password: 12345678 });

    expect(errors[0].property).toBe('password');
    expect(errors[0].constraints).toHaveProperty('isString');
  });

  it('отклоняет пустое тело: все поля обязательны', async () => {
    const errors = await validateWith({});

    expect(errors.map((error) => error.property).sort()).toEqual(
      [...requiredFields].sort(),
    );
  });
});

describe('RegistrationUserDto: телефон', () => {
  const validatePhone = (phone: unknown) =>
    validate(
      plainToInstance(RegistrationUserDto, {
        ...VALID_REGISTRATION,
        phone,
      }),
    );

  it('принимает телефон в формате +7XXXXXXXXXX', async () => {
    await expect(validatePhone('+79991234567')).resolves.toHaveLength(0);
  });

  it.each([
    ['+7 (999) 123-45-67', '+79991234567'],
    ['8 (999) 123-45-67', '+79991234567'],
    ['9991234567', '+79991234567'],
    [' 7 999 123 45 67 ', '+79991234567'],
  ])('нормализует телефон %s в %s', async (raw, expected) => {
    const dto = plainToInstance(RegistrationUserDto, {
      ...VALID_REGISTRATION,
      phone: raw,
    });

    expect(dto.phone).toBe(expected);
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('отклоняет телефон неверного формата', async () => {
    const errors = await validatePhone('12345');

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('phone');
    expect(errors[0].constraints).toMatchObject({
      matches: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
    });
  });

  it('отклоняет телефон с буквами', async () => {
    const errors = await validatePhone('+7 (999) abc-45-67');

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('phone');
    expect(errors[0].constraints).toMatchObject({
      matches: 'Телефон должен быть валидным номером в формате +7XXXXXXXXXX!',
    });
  });

  it('отклоняет телефон не-строку', async () => {
    const errors = await validatePhone(79991234567);

    expect(errors[0].property).toBe('phone');
    expect(errors[0].constraints).toHaveProperty('isString');
  });
});
