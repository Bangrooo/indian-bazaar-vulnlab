import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Forward rejected async Express 4 handlers to the central error handler. */
export function asyncHandler(
  handler: (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
}
