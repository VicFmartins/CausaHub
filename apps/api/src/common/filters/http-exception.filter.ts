import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<
      Request & { user?: { id?: string }; requestId?: string }
    >();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'Internal server error';
    let details: unknown;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const payload = exception.getResponse();

      if (typeof payload === 'string') {
        message = payload;
      } else if (payload && typeof payload === 'object') {
        const responsePayload = payload as Record<string, unknown>;
        const responseMessage = responsePayload.message;

        message = Array.isArray(responseMessage)
          ? responseMessage.join(', ')
          : String(responseMessage ?? exception.message);
        details = Array.isArray(responseMessage)
          ? responseMessage
          : responsePayload.details;
        code = String(
          responsePayload.error ??
            HttpStatus[statusCode] ??
            'HTTP_EXCEPTION',
        )
          .replace(/\s+/g, '_')
          .toUpperCase();
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    const body: Record<string, unknown> = {
      statusCode,
      code,
      message,
      requestId: request.requestId ?? null,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (details !== undefined) {
      body.details = details;
    }

    this.logger.error(
      JSON.stringify({
        type: 'http_error',
        method: request.method,
        path: request.url,
        statusCode,
        code,
        message,
        requestId: request.requestId ?? null,
        userId: request.user?.id ?? null,
        stack: exception instanceof Error ? exception.stack : undefined,
      }),
    );

    response.status(statusCode).json(body);
  }
}
