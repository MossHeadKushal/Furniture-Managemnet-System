import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, query, withTransaction } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.resolve(__dirname, '../../../database/migrations');

/**
 * Run pending SQL migrations from database/migrations in lexical order.
 */
export const runMigrations = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const files = (await fs.readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const appliedResult = await query('SELECT filename FROM schema_migrations');
  const appliedSet = new Set(appliedResult.rows.map((row) => row.filename));

  let appliedCount = 0;

  for (const file of files) {
    if (appliedSet.has(file)) {
      continue;
    }

    const filePath = path.join(migrationsDir, file);
    const sql = await fs.readFile(filePath, 'utf8');

    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING',
        [file]
      );
    });

    console.log(`[Migration] Applied: ${file}`);
    appliedCount += 1;
  }

  if (appliedCount === 0) {
    console.log('[Migration] No pending migrations.');
  } else {
    console.log(`[Migration] Completed ${appliedCount} migration(s).`);
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  runMigrations()
    .then(async () => {
      await closePool();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('[Migration Failed]', error.message);
      await closePool();
      process.exit(1);
    });
}
