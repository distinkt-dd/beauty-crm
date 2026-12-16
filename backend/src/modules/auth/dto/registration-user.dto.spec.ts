import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LoginUserDto } from './login-user.dto.js';
import { RegistrationUserDto } from './registration-user.dto.js';

describe.each([RegistrationUserDto, LoginUserDto])(
  '%s',
  (DtoClass) => {
    const VALID = {
      email: 'dmitry@example.com',
      password: 'password123',
    };

    const validateWith = (payload: Record<string, unknown>) =>
      validate(plainToInstance(DtoClass, payload));

    it('принимает корректный email и пароль', async () => {
      await expect(validateWith(VALID)).resolves.toHaveLength(0);
    });

    it('нормализует email: убирает пробелы по краям и приводит к нижнему регистру', async () => {
      const dto = plainToInstance(DtoClass, {
        ...VALID,
        email: '  Dmitry@Example.COM ',
      });

      expect(dto.email).toBe('dmitry@example.com');
      await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it('отклоняет email без символа @', async () => {
      const errors = await validateWith({
        ...VALID,
        email: 'dmitry.example.com',
      });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('email');
      expect(errors[0].constraints).toMatchObject({
        isEmail: 'Email должен быть валидным email адресом!',
      });
    });

    it('отклоняет пароль короче 8 символов', async () => {
      const errors = await validateWith({ ...VALID, password: '1234567' });

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('password');
      expect(errors[0].constraints).toMatchObject({
        minLength: 'Минимальная длина пароля - 8 символов!',
      });
    });

    it('отклоняет пароль длиннее 32 символов', async () => {
      const errors = await validateWith({
        ...VALID,
        password: 'a'.repeat(33),
      });

      expect(errors[0].property).toBe('password');
      expect(errors[0].constraints).toMatchObject({
        maxLength: 'Максимальная длина пароля - 32 символа!',
      });
    });

    it('отклоняет пароль не-строку', async () => {
      const errors = await validateWith({ ...VALID, password: 12345678 });

      expect(errors[0].property).toBe('password');
      expect(errors[0].constraints).toHaveProperty('isString');
    });

    it('отклоняет пустое тело: оба поля обязательны', async () => {
      const errors = await validateWith({});

      expect(errors.map((error) => error.property).sort()).toEqual([
        'email',
        'password',
      ]);
    });
  },
);
