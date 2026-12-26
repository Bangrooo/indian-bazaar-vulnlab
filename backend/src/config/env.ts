import 'dotenv/config';

/** Centralized environment configuration for the local storefront. */
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgresql://vulnlab:vulnlab_dev_password@127.0.0.1:5432/vulnlab?schema=public',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-insecure-secret-change-me',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://127.0.0.1:3000',
  mockInternalUrl: process.env.MOCK_INTERNAL_URL ?? 'http://127.0.0.1:3001',
  sandboxDir: process.env.SANDBOX_DIR ?? './sandbox',
} as const;
