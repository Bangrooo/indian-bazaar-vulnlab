/**
 * Minimal structured logger (console-based).
 *
 * Keeps request/response visibility without pulling in a logging framework.
 * Replace with a structured production logger if the service grows.
 */
type LogMeta = Record<string, unknown>;

function timestamp(): string {
  return new Date().toISOString();
}

export const logger = {
  info(message: string, meta?: LogMeta): void {
    console.log(`[${timestamp()}] [INFO] ${message}`, meta ?? '');
  },
  warn(message: string, meta?: LogMeta): void {
    console.warn(`[${timestamp()}] [WARN] ${message}`, meta ?? '');
  },
  error(message: string, meta?: LogMeta): void {
    console.error(`[${timestamp()}] [ERROR] ${message}`, meta ?? '');
  },
  debug(message: string, meta?: LogMeta): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[${timestamp()}] [DEBUG] ${message}`, meta ?? '');
    }
  },
};
