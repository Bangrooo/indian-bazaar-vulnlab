import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '../..');
const dataDir = process.env.DB_DATA_DIR ?? path.join(projectRoot, '.local', 'northstar-postgres');
const readyFile = process.env.DB_READY_FILE ?? path.join(projectRoot, '.local', 'northstar-postgres.ready');
const database = process.env.DB_NAME ?? 'vulnlab';
const user = process.env.DB_USER ?? 'vulnlab';
const password = process.env.DB_PASSWORD ?? 'vulnlab_dev_password';

function availablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

const port = process.env.DB_PORT ? Number(process.env.DB_PORT) : await availablePort();
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid database port: ${process.env.DB_PORT}`);
}

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user,
  password,
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
  postgresFlags: ['-h', '127.0.0.1'],
});

let stopping = false;
async function shutdown(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  await rm(readyFile, { force: true });
  try {
    await pg.stop();
  } catch (error) {
    console.error(`Could not stop local PostgreSQL: ${error instanceof Error ? error.message : String(error)}`);
    exitCode = 1;
  }
  process.exit(exitCode);
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());

try {
  await rm(readyFile, { force: true });
  if (!existsSync(path.join(dataDir, 'PG_VERSION'))) {
    await pg.initialise();
  }
  await pg.start();

  // The default postgres database always exists. Create the application
  // database once, then reuse it on subsequent launches.
  const client = pg.getPgClient('postgres', '127.0.0.1');
  try {
    await client.connect();
    const result = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
    if (result.rowCount === 0) {
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(database)}`);
    }
  } finally {
    await client.end().catch(() => undefined);
  }

  const databaseUrl = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:${port}/${encodeURIComponent(database)}?schema=public`;
  await mkdir(path.dirname(readyFile), { recursive: true });
  await writeFile(readyFile, `${databaseUrl}\n`, { mode: 0o600 });
  console.log(`LOCAL_POSTGRES_READY port=${port} database=${database}`);

  // Keep the database runner alive until the launcher stops it.
  setInterval(() => {}, 60000);
} catch (error) {
  console.error(`Local PostgreSQL failed to start: ${error instanceof Error ? error.message : String(error)}`);
  await shutdown(1);
}
