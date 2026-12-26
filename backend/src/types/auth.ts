import type { Role } from '@prisma/client';

/** User shape safe to expose through API responses. */
export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthContext {
  user: PublicUser;
  sessionId: string;
}
