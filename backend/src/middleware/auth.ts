import type { Role } from '@prisma/client';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { getAuthContext } from '../services/authService';
import { ApiError } from '../utils/http';
import { readSessionCookie } from '../utils/cookies';

/** Require a valid, unrevoked bearer-token session. */
export const requireAuth: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const authorization = req.get('authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1].trim() ?? readSessionCookie(req);
  if (!token) {
    next(new ApiError(401, 'AUTH_REQUIRED', 'Authentication required'));
    return;
  }

  void getAuthContext(token)
    .then((context) => {
      req.auth = context;
      next();
    })
    .catch(next);
};

/** Allow only the specified roles; must run after requireAuth. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      next(new ApiError(401, 'AUTH_REQUIRED', 'Authentication required'));
      return;
    }
    if (!roles.includes(req.auth.user.role)) {
      next(new ApiError(403, 'FORBIDDEN', 'You do not have permission for this action'));
      return;
    }
    next();
  };
}
