import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";

@Catch(HttpException)
export class RateLimitHeadersFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const body = exception.getResponse();

    if (status === HttpStatus.TOO_MANY_REQUESTS) {
      const retryAfter =
        typeof body === "object" &&
        body !== null &&
        "retryAfter" in body &&
        typeof (body as { retryAfter?: unknown }).retryAfter === "number"
          ? (body as { retryAfter: number }).retryAfter
          : 60;
      response.setHeader("Retry-After", String(retryAfter));
    }

    response.status(status).json(
      typeof body === "string"
        ? { statusCode: status, message: body }
        : body
    );
  }
}
