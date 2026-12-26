import { createApp } from './app';
import { env } from './config/env';
import { closeDatabase } from './config/database';
import { logger } from './utils/logger';

const app = createApp();

const server = app.listen(env.port, '127.0.0.1', () => {
  logger.info('Indian Bazaar API started', {
    port: env.port,
    environment: env.nodeEnv,
  });
});

let shuttingDown = false;
const shutdown = (signal: string): void => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Received ${signal}, shutting down gracefully`);
  server.close(() => {
    void closeDatabase()
      .catch((error: Error) => logger.warn('Prisma client shutdown failed', { error: error.message }))
      .finally(() => process.exit(0));
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
