import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import {
  AllExceptionsFilter,
  TErrorResponse,
} from './all-exceptions.filter.js';

const prismaError = (
  code: string,
  meta?: Record<string, unknown>,
): Prisma.PrismaClientKnownRequestError =>
  new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: 'test',
    meta,
  });

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let status: ReturnType<typeof vi.fn>;
  let json: ReturnType<typeof vi.fn>;
  let host: ArgumentsHost;
  let logErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    status = vi.fn();
    json = vi.fn();

    const response = { status, json };
    status.mockReturnValue(response);

    host = {
      switchToHttp: () => ({
        getResponse: () => response,
      }),
    } as unknown as ArgumentsHost;

    logErrorSpy = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    filter = new AllExceptionsFilter();
  });

  afterEach(() => {
    logErrorSpy.mockRestore();
  });

  const handle = (exception: unknown) => {
    filter.catch(exception, host);

    return {
      statusCode: status.mock.calls.at(-1)?.[0] as number,
      body: json.mock.calls.at(-1)?.[0] as TErrorResponse,
    };
  };

  it('возвращает HttpException в едином формате', () => {
    const { statusCode, body } = handle(
      new ConflictException('Пользователь с таким email уже существует!'),
    );

    expect(statusCode).toBe(HttpStatus.CONFLICT);
    expect(body).toEqual({
      statusCode: HttpStatus.CONFLICT,
      error: 'Conflict',
      message: 'Пользователь с таким email уже существует!',
    });
    expect(logErrorSpy).not.toHaveBeenCalled();
  });

  it('поддерживает HttpException со строковым ответом', () => {
    const { statusCode, body } = handle(
      new HttpException('Доступ запрещён', HttpStatus.FORBIDDEN),
    );

    expect(statusCode).toBe(HttpStatus.FORBIDDEN);
    expect(body).toEqual({
      statusCode: HttpStatus.FORBIDDEN,
      error: 'Forbidden',
      message: 'Доступ запрещён',
    });
  });

  it('сохраняет массив сообщений ошибки валидации', () => {
    const { statusCode, body } = handle(
      new BadRequestException({
        message: ['Email должен быть строкой!', 'Пароль должен быть строкой!'],
        error: 'Bad Request',
      }),
    );

    expect(statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(body).toEqual({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      message: ['Email должен быть строкой!', 'Пароль должен быть строкой!'],
    });
  });

  it('превращает P2002 для email пользователя в 409 с понятным сообщением', () => {
    const { statusCode, body } = handle(
      prismaError('P2002', {
        modelName: 'User',
        target: ['email'],
      }),
    );

    expect(statusCode).toBe(HttpStatus.CONFLICT);
    expect(body).toEqual({
      statusCode: HttpStatus.CONFLICT,
      error: 'Conflict',
      message: 'Пользователь с таким email уже существует!',
    });
  });

  it('превращает P2002 для телефона из driver adapter constraint в 409', () => {
    const { statusCode, body } = handle(
      prismaError('P2002', {
        modelName: 'User',
        driverAdapterError: {
          cause: {
            kind: 'UniqueConstraintViolation',
            constraint: { index: 'users_phone_key' },
          },
        },
      }),
    );

    expect(statusCode).toBe(HttpStatus.CONFLICT);
    expect(body).toEqual({
      statusCode: HttpStatus.CONFLICT,
      error: 'Conflict',
      message: 'Пользователь с таким телефоном уже существует!',
    });
  });

  it('возвращает общее сообщение для уникальности в другой модели', () => {
    const { statusCode, body } = handle(
      prismaError('P2002', {
        modelName: 'Client',
        target: ['email'],
      }),
    );

    expect(statusCode).toBe(HttpStatus.CONFLICT);
    expect(body.message).toBe('Запись с такими данными уже существует!');
  });

  it('превращает P2025 в 404', () => {
    const { statusCode, body } = handle(prismaError('P2025'));

    expect(statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(body).toEqual({
      statusCode: HttpStatus.NOT_FOUND,
      error: 'Not Found',
      message: 'Запись не найдена!',
    });
  });

  it('превращает P2003 в 409', () => {
    const { statusCode, body } = handle(prismaError('P2003'));

    expect(statusCode).toBe(HttpStatus.CONFLICT);
    expect(body).toEqual({
      statusCode: HttpStatus.CONFLICT,
      error: 'Conflict',
      message: 'Операция невозможна: запись связана с другими данными!',
    });
  });

  it('превращает PrismaClientValidationError в 400', () => {
    const { statusCode, body } = handle(
      new Prisma.PrismaClientValidationError('Invalid query', {
        clientVersion: 'test',
      }),
    );

    expect(statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(body).toEqual({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      message: 'Некорректные данные запроса!',
    });
  });

  it('превращает ошибку Prisma с неизвестным кодом в 500 и логирует её', () => {
    const error = prismaError('P1000');
    const { statusCode, body } = handle(error);

    expect(statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(body).toEqual({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Внутренняя ошибка сервера!',
    });
    expect(logErrorSpy).toHaveBeenCalledWith(error.stack);
  });

  it.each(['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'])(
    'превращает JWT-ошибку %s в 401',
    (name) => {
      const error = new Error('jwt error');
      error.name = name;

      const { statusCode, body } = handle(error);

      expect(statusCode).toBe(HttpStatus.UNAUTHORIZED);
      expect(body).toEqual({
        statusCode: HttpStatus.UNAUTHORIZED,
        error: 'Unauthorized',
        message: 'Refresh токен недействителен или истёк!',
      });
      expect(logErrorSpy).not.toHaveBeenCalled();
    },
  );

  it('скрывает детали неизвестной ошибки за 500 и логирует её', () => {
    const error = new Error('boom');
    const { statusCode, body } = handle(error);

    expect(statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(body).toEqual({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Внутренняя ошибка сервера!',
    });
    expect(logErrorSpy).toHaveBeenCalledWith(error.stack);
  });

  it('обрабатывает выброшенное не-Error значение как 500', () => {
    const { statusCode, body } = handle('boom');

    expect(statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(body.message).toBe('Внутренняя ошибка сервера!');
    expect(logErrorSpy).toHaveBeenCalledWith('boom');
  });
});
