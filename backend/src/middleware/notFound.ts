import type { NextFunction, Request, Response } from 'express';

/** Uniform JSON 404 for unmatched routes. */
export function notFound(
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
}
