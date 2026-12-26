import jwt, { type JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env';
import { ApiError } from './http';

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
const JWT_ISSUER = 'vulnlab-backend';
const JWT_AUDIENCE = 'vulnlab';

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  sid: string;
  type: 'access';
}

function jwtSecret(): string {
  // Reading at call time also makes isolated tests straightforward.
  return process.env.JWT_SECRET ?? env.jwtSecret;
}

export interface IssuedToken {
  token: string;
  expiresAt: Date;
}

/** Issue a signed access token tied to one revocable database session. */
export function issueAccessToken(
  userId: string,
  sessionId: string,
): IssuedToken {
  const token = jwt.sign(
    { sid: sessionId, type: 'access' },
    jwtSecret(),
    {
      subject: userId,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  );
  const decoded = jwt.decode(token) as JwtPayload;
  const expiresAt = new Date(
    (decoded.exp ?? Math.floor(Date.now() / 1000) + ACCESS_TOKEN_TTL_SECONDS) *
      1000,
  );
  return { token, expiresAt };
}

/** Verify signature, claims, issuer, audience, and expiration. */
export function readAccessToken(token: string): AccessTokenPayload {
  try {
    const payload = jwt.verify(token, jwtSecret(), {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (
      typeof payload === 'string' ||
      !payload.sub ||
      typeof payload.sid !== 'string' ||
      payload.type !== 'access'
    ) {
      throw new Error('Invalid access token payload');
    }
    return payload as AccessTokenPayload;
  } catch {
    throw new ApiError(401, 'INVALID_TOKEN', 'Invalid or expired access token');
  }
}
