import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/http';
import { logger } from '../utils/logger';

interface HttpError extends Error {
  statusCode?: number;
}

/** Central error handler. Never leaks stack traces or internals to clients. */
export function errorHandler(
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  const statusCode = err.statusCode ?? 500;
  logger.error(err.message, { statusCode, stack: err.stack });

  res.status(statusCode).json({
    error: {
      code: statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR',
      message: statusCode === 500 ? 'Internal server error' : err.message,
    },
  });
}
