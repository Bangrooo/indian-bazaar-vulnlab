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

// Keep this test independent of a running PostgreSQL instance.
vi.mock('../src/config/database', () => ({
  checkDatabase: vi.fn(),
}));

import { createApp } from '../src/app';
import { checkDatabase } from '../src/config/database';

const checkDatabaseMock = vi.mocked(checkDatabase);
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  baseUrl = `http://127.0.0.1:${port}`;
});

beforeEach(() => {
  checkDatabaseMock.mockReset();
});

afterAll(
  () =>
    new Promise<void>((resolve) => {
      server.close(() => resolve());
    }),
);

describe('GET /api/v1/health/db', () => {
  it('reports connected when the database probe succeeds', async () => {
    checkDatabaseMock.mockResolvedValue(undefined);

    const res = await fetch(`${baseUrl}/api/v1/health/db`);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.database).toBe('connected');
    expect(checkDatabaseMock).toHaveBeenCalledOnce();
  });

  it('returns a safe 503 response when the database is unavailable', async () => {
    checkDatabaseMock.mockRejectedValue(new Error('connection refused'));

    const res = await fetch(`${baseUrl}/api/v1/health/db`);
    expect(res.status).toBe(503);

    const body = await res.json();
    expect(body.status).toBe('error');
    expect(body.database).toBe('unreachable');
    expect(JSON.stringify(body)).not.toContain('connection refused');
  });
});
