import { Role, type Prisma, type User } from '@prisma/client';
import { prisma } from '../config/database';
import type { AuthContext, PublicUser } from '../types/auth';
import { ApiError } from '../utils/http';
import { hashPassword, verifyPassword } from '../utils/password';
import { issueAccessToken, readAccessToken, type AccessTokenPayload } from '../utils/tokens';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProfileInput {
  name?: string;
  email?: string;
  role?: Role;
}

export interface AuthResponse {
  user: PublicUser;
  token: string;
  expiresAt: Date;
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

async function createSession(
  userId: string,
  db: Prisma.TransactionClient,
): Promise<Omit<AuthResponse, 'user'>> {
  const session = await db.session.create({
    data: {
      userId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
  return issueAccessToken(userId, session.id);
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const passwordHash = await hashPassword(input.password);
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: input.email.trim().toLowerCase(),
          passwordHash,
          role: Role.USER,
        },
      });
      const session = await createSession(user.id, tx);
      return { user: toPublicUser(user), ...session };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
    }
    throw error;
  }
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({
    where: { email: input.email.trim().toLowerCase() },
  });
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const session = await prisma.$transaction((tx) => createSession(user.id, tx));
  return { user: toPublicUser(user), ...session };
}

export async function loginWithToken(token: string): Promise<AuthResponse> {
  const payload = readAccessToken(token) as AccessTokenPayload & { email?: string };
  const identifier = (payload.email ?? payload.sub).toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: identifier } });
  if (!user) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or token');
  // Legacy token flow creates a fresh local session for the identified user.
  const session = await prisma.$transaction((tx) => createSession(user.id, tx));
  return { user: toPublicUser(user), ...session };
}

export async function getAuthContext(token: string): Promise<AuthContext> {
  const payload = readAccessToken(token);
  const session = await prisma.session.findFirst({
    where: {
      id: payload.sid,
      userId: payload.sub,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { user: true },
  });
  if (!session) {
    throw new ApiError(401, 'INVALID_SESSION', 'Session is invalid or expired');
  }
  return {
    user: toPublicUser(session.user),
    sessionId: session.id,
  };
}

export async function logout(sessionId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getProfile(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(401, 'INVALID_SESSION', 'User no longer exists');
  }
  return toPublicUser(user);
}

export async function updateProfile(
  userId: string,
  input: ProfileInput,
): Promise<PublicUser> {
  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.email !== undefined
          ? { email: input.email.trim().toLowerCase() }
          : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
      },
    });
    return toPublicUser(user);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(409, 'EMAIL_IN_USE', 'An account with this email already exists');
    }
    throw error;
  }
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect');
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { passwordHash } });
    await tx.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });
}

export async function listUsers(): Promise<PublicUser[]> {
  return prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
