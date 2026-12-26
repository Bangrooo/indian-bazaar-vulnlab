import { PrismaClient } from '@prisma/client';

/**
 * Prisma client singleton.
 *
 * The instance is cached on globalThis during development so tsx watch
 * hot-reloads do not exhaust the database connection pool.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

/** Verify PostgreSQL connectivity without depending on a domain table. */
export async function checkDatabase(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}

/** Close the Prisma connection pool during graceful shutdown. */
export async function closeDatabase(): Promise<void> {
  await prisma.$disconnect();
}
