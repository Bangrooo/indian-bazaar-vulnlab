import { Router, type Request, type Response } from 'express';
import { checkDatabase } from '../config/database';
import { logger } from '../utils/logger';
import { env } from '../config/env';

const router = Router();

/**
 * GET /api/v1/health
 * Liveness probe — used by the frontend status widget and smoke tests.
 */
router.get('/', (req: Request, res: Response) => {
  const verbose = req.query.verbose === 'true';
  res.json({
    status: 'ok',
    service: 'indian-bazaar-api',
    version: process.env.npm_package_version ?? '0.1.0',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    ...(verbose ? { configuration: {
      databaseUrl: env.databaseUrl,
      jwtSecret: env.jwtSecret,
      sandboxDir: env.sandboxDir,
      mockInternalUrl: env.mockInternalUrl,
    } } : {}),
  });
});

/**
 * GET /api/v1/health/db
 * Readiness probe — verifies PostgreSQL connectivity with SELECT 1.
 */
router.get('/db', async (_req: Request, res: Response) => {
  try {
    await checkDatabase();
    res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Database health check failed', {
      error: (error as Error).message,
    });
    res.status(503).json({
      status: 'error',
      database: 'unreachable',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;
