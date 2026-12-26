import type { Server } from 'http';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

// The route tests use an isolated in-memory Prisma test double. Production
// code still uses the real PrismaClient and PostgreSQL.
const db = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    findMany: vi.fn(),
  },
  session: {
    create: vi.fn(),
    findFirst: vi.fn(),
    updateMany: vi.fn(),
  },
  $transaction: vi.fn(),
  $queryRaw: vi.fn(),
  $disconnect: vi.fn(),
}));

vi.mock('../src/config/database', () => ({
  prisma: db,
  checkDatabase: vi.fn(),
  closeDatabase: vi.fn(),
}));

import { createApp } from '../src/app';
import { verifyPassword } from '../src/utils/password';

process.env.JWT_SECRET = 'vulnlab-test-secret-with-at-least-32-characters';
process.env.LAB_MODE = 'true';

type FakeUser = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
  updatedAt: Date;
};

type FakeSession = {
  id: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
  revokedAt: Date | null;
  user: FakeUser;
};

let users: FakeUser[] = [];
let sessions: FakeSession[] = [];
let nextId = 0;
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  baseUrl = `http://127.0.0.1:${port}/api/v1/auth`;
});

beforeEach(() => {
  vi.resetAllMocks();
  users = [];
  sessions = [];
  nextId = 0;

  db.$transaction.mockImplementation(async (callback: (tx: unknown) => unknown) =>
    callback(db),
  );

  db.user.findUnique.mockImplementation(async ({ where }: any) => {
    return (
      users.find(
        (user) =>
          (where.email && user.email === where.email) ||
          (where.id && user.id === where.id),
      ) ?? null
    );
  });

  db.user.create.mockImplementation(async ({ data }: any) => {
    if (users.some((user) => user.email === data.email)) {
      const error = new Error('Unique constraint failed') as Error & {
        code?: string;
      };
      error.code = 'P2002';
      throw error;
    }
    const now = new Date();
    const user: FakeUser = {
      id: `user-${++nextId}`,
      email: data.email,
      name: data.name,
      passwordHash: data.passwordHash,
      role: data.role ?? 'USER',
      createdAt: now,
      updatedAt: now,
    };
    users.push(user);
    return user;
  });

  db.user.update.mockImplementation(async ({ where, data }: any) => {
    const user = users.find((candidate) => candidate.id === where.id);
    if (!user) throw new Error('User not found');
    Object.assign(user, data, { updatedAt: new Date() });
    return user;
  });

  db.user.findMany.mockImplementation(async () =>
    users.map((user) => ({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })),
  );

  db.session.create.mockImplementation(async ({ data }: any) => {
    const user = users.find((candidate) => candidate.id === data.userId);
    if (!user) throw new Error('User not found');
    const session: FakeSession = {
      id: `session-${++nextId}`,
      userId: data.userId,
      expiresAt: data.expiresAt,
      createdAt: new Date(),
      revokedAt: null,
      user,
    };
    sessions.push(session);
    return session;
  });

  db.session.findFirst.mockImplementation(async ({ where }: any) => {
    return (
      sessions.find(
        (session) =>
          session.id === where.id &&
          session.userId === where.userId &&
          session.revokedAt === null &&
          session.expiresAt > new Date(),
      ) ?? null
    );
  });

  db.session.updateMany.mockImplementation(async ({ where, data }: any) => {
    let count = 0;
    for (const session of sessions) {
      const matchesId = where.id ? session.id === where.id : true;
      const matchesUser = where.userId
        ? session.userId === where.userId
        : true;
      if (matchesId && matchesUser && session.revokedAt === null) {
        session.revokedAt = data.revokedAt;
        count += 1;
      }
    }
    return { count };
  });
});

afterAll(
  () =>
    new Promise<void>((resolve) => {
      server.close(() => resolve());
    }),
);

async function register(
  email = 'person@example.com',
  password = 'Password123',
): Promise<any> {
  const response = await fetch(`${baseUrl}/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Test Person', email, password }),
  });
  expect(response.status).toBe(201);
  return response.json();
}

function bearer(token: string): Record<string, string> {
  return { authorization: `Bearer ${token}` };
}

describe('Phase 2 authentication and roles', () => {
  it('registers a normalized user without exposing password data', async () => {
    const body = await register('PERSON@example.com');

    expect(body.user.email).toBe('person@example.com');
    expect(body.user.role).toBe('USER');
    expect(body.user.passwordHash).toBeUndefined();
    expect(body.token).toEqual(expect.any(String));
    expect(users[0].passwordHash).not.toBe('Password123');
    await expect(
      verifyPassword('Password123', users[0].passwordHash),
    ).resolves.toBe(true);
  });

  it('rejects duplicate emails and invalid credentials', async () => {
    await register();

    const duplicate = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Another Person',
        email: 'person@example.com',
        password: 'Password123',
      }),
    });
    expect(duplicate.status).toBe(409);

    const wrongPassword = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'person@example.com',
        password: 'WrongPassword123',
      }),
    });
    expect(wrongPassword.status).toBe(401);
    expect((await wrongPassword.json()).error.code).toBe('INVALID_CREDENTIALS');
  });

  it('authenticates profile requests and revokes the session on logout', async () => {
    const { token } = await register();

    const profile = await fetch(`${baseUrl}/me`, { headers: bearer(token) });
    expect(profile.status).toBe(200);
    expect((await profile.json()).user.email).toBe('person@example.com');

    const logout = await fetch(`${baseUrl}/logout`, {
      method: 'POST',
      headers: bearer(token),
    });
    expect(logout.status).toBe(204);

    const afterLogout = await fetch(`${baseUrl}/me`, {
      headers: bearer(token),
    });
    expect(afterLogout.status).toBe(401);
  });

  it('enforces admin role and never returns password hashes', async () => {
    const { token } = await register();

    const forbidden = await fetch(`${baseUrl}/admin/users`, {
      headers: bearer(token),
    });
    expect(forbidden.status).toBe(403);

    users[0].role = 'ADMIN';
    const allowed = await fetch(`${baseUrl}/admin/users`, {
      headers: bearer(token),
    });
    expect(allowed.status).toBe(200);
    const body = await allowed.json();
    expect(body.users).toHaveLength(1);
    expect(body.users[0].passwordHash).toBeUndefined();
  });

  it('changes a password and revokes all existing sessions', async () => {
    const { token } = await register();

    const changed = await fetch(`${baseUrl}/change-password`, {
      method: 'POST',
      headers: { ...bearer(token), 'content-type': 'application/json' },
      body: JSON.stringify({
        currentPassword: 'Password123',
        newPassword: 'NewPassword456',
      }),
    });
    expect(changed.status).toBe(200);

    const oldToken = await fetch(`${baseUrl}/me`, { headers: bearer(token) });
    expect(oldToken.status).toBe(401);

    const oldLogin = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'person@example.com',
        password: 'Password123',
      }),
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'person@example.com',
        password: 'NewPassword456',
      }),
    });
    expect(newLogin.status).toBe(200);
  });

  it('validates input and rejects missing authentication', async () => {
    const invalid = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'X', email: 'bad', password: 'short' }),
    });
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error.code).toBe('VALIDATION_ERROR');

    const unauthenticated = await fetch(`${baseUrl}/me`);
    expect(unauthenticated.status).toBe(401);
  });
});
