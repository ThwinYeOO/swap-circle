import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiError } from '@swapcircle/shared';

interface HttpResponse {
  status(statusCode: number): {
    json(body: ApiError): void;
  };
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<HttpResponse>();
    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    if (!isHttpException) {
      this.logger.error(
        'Unhandled API exception',
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(statusCode).json({
      error: {
        code: `HTTP_${statusCode}`,
        message: isHttpException
          ? this.getMessage(exception.getResponse(), exception.message)
          : 'Internal server error',
      },
    });
  }

  private getMessage(body: string | object, fallback: string): string {
    if (typeof body === 'string') {
      return body;
    }

    if ('message' in body) {
      const message = body.message;
      if (typeof message === 'string') {
        return message;
      }
      if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
        return message.join('; ');
      }
    }

    return fallback;
  }
}
