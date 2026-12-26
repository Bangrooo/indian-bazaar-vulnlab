import cors from 'cors';
import express, { type Express } from 'express';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { requestLogger } from './middleware/requestLogger';
import apiRoutes from './routes';

/**
 * Express application factory.
 *
 * Kept separate from `index.ts` (which binds the port) so tests can mount
 * the app on an ephemeral port without side effects.
 */
export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: env.frontendUrl, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);

  // Versioned REST API namespace.
  app.use('/api/v1', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
