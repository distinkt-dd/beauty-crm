import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';

const INTERNAL_ERROR_MESSAGE = 'Внутренняя ошибка сервера!';
const INVALID_REFRESH_TOKEN_MESSAGE = 'Refresh токен недействителен или истёк!';

const HTTP_ERROR_NAMES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'Bad Request',
  [HttpStatus.UNAUTHORIZED]: 'Unauthorized',
  [HttpStatus.FORBIDDEN]: 'Forbidden',
  [HttpStatus.NOT_FOUND]: 'Not Found',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'Method Not Allowed',
  [HttpStatus.CONFLICT]: 'Conflict',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Unprocessable Entity',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'Payload Too Large',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Too Many Requests',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Internal Server Error',
};

const JWT_ERROR_NAMES = new Set([
  'JsonWebTokenError',
  'TokenExpiredError',
  'NotBeforeError',
]);

export type TErrorResponse = {
  statusCode: number;
  error: string;
  message: string | string[];
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const errorResponse = this.toErrorResponse(exception);

    if (errorResponse.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logError(exception);
    }

    response.status(errorResponse.statusCode).json(errorResponse);
  }

  private toErrorResponse(exception: unknown): TErrorResponse {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.fromPrismaKnownRequestError(exception);
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return this.createResponse(
        HttpStatus.BAD_REQUEST,
        'Некорректные данные запроса!',
      );
    }

    if (this.isJwtError(exception)) {
      return this.createResponse(
        HttpStatus.UNAUTHORIZED,
        INVALID_REFRESH_TOKEN_MESSAGE,
      );
    }

    return this.createResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      INTERNAL_ERROR_MESSAGE,
    );
  }

  private fromHttpException(exception: HttpException): TErrorResponse {
    const statusCode = exception.getStatus();
    if (statusCode === HttpStatus.PAYLOAD_TOO_LARGE) {
      return this.createResponse(
        statusCode,
        'Размер файла не должен превышать 7 МБ!',
      );
    }
    const exceptionResponse = exception.getResponse();

    if (typeof exceptionResponse === 'string') {
      return this.createResponse(statusCode, exceptionResponse);
    }

    if (exceptionResponse && typeof exceptionResponse === 'object') {
      const body = exceptionResponse as { message?: unknown; error?: unknown };
      const message = this.normalizeMessage(body.message) ?? exception.message;

      return {
        statusCode,
        error:
          typeof body.error === 'string'
            ? body.error
            : (HTTP_ERROR_NAMES[statusCode] ?? exception.name),
        message,
      };
    }

    return this.createResponse(statusCode, exception.message);
  }

  private fromPrismaKnownRequestError(
    exception: Prisma.PrismaClientKnownRequestError,
  ): TErrorResponse {
    switch (exception.code) {
      case 'P2002':
        return this.createResponse(
          HttpStatus.CONFLICT,
          this.getUniqueConstraintMessage(exception),
        );
      case 'P2025':
        return this.createResponse(HttpStatus.NOT_FOUND, 'Запись не найдена!');
      case 'P2003':
        return this.createResponse(
          HttpStatus.CONFLICT,
          'Операция невозможна: запись связана с другими данными!',
        );
      default:
        return this.createResponse(
          HttpStatus.INTERNAL_SERVER_ERROR,
          INTERNAL_ERROR_MESSAGE,
        );
    }
  }

  private getUniqueConstraintMessage(
    exception: Prisma.PrismaClientKnownRequestError,
  ): string {
    const target = this.getPrismaUniqueTarget(exception);
    const modelName = exception.meta?.modelName;
    const isUser = modelName === undefined || modelName === 'User';

    if (isUser && target.includes('phone')) {
      return 'Пользователь с таким телефоном уже существует!';
    }

    if (isUser && target.includes('email')) {
      return 'Пользователь с таким email уже существует!';
    }

    return 'Запись с такими данными уже существует!';
  }

  private getPrismaUniqueTarget(
    exception: Prisma.PrismaClientKnownRequestError,
  ): string {
    const meta = exception.meta;
    const parts: string[] = [];

    if (Array.isArray(meta?.target)) {
      parts.push(...meta.target.map(String));
    } else if (typeof meta?.target === 'string') {
      parts.push(meta.target);
    }

    const adapterError = meta?.driverAdapterError as
      | { cause?: { constraint?: { fields?: unknown; index?: unknown } } }
      | undefined;
    const constraint = adapterError?.cause?.constraint;

    if (Array.isArray(constraint?.fields)) {
      parts.push(...constraint.fields.map(String));
    }

    if (typeof constraint?.index === 'string') {
      parts.push(constraint.index);
    }

    return parts.join(',').toLowerCase();
  }

  private normalizeMessage(value: unknown): string | string[] | null {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map(String);
    return null;
  }

  private isJwtError(exception: unknown): boolean {
    return exception instanceof Error && JWT_ERROR_NAMES.has(exception.name);
  }

  private createResponse(
    statusCode: number,
    message: string | string[],
  ): TErrorResponse {
    return {
      statusCode,
      error: HTTP_ERROR_NAMES[statusCode] ?? 'Error',
      message,
    };
  }

  private logError(exception: unknown): void {
    if (exception instanceof Error) {
      this.logger.error(exception.stack ?? exception.message);
      return;
    }

    this.logger.error(String(exception));
  }
}
