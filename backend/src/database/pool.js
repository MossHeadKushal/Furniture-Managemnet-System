import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

export const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.database,
  user: env.db.user,
  password: env.db.password,
  max: env.db.max,
  idleTimeoutMillis: env.db.idleTimeoutMillis,
  connectionTimeoutMillis: env.db.connectionTimeoutMillis,
});

pool.on('error', (err) => {
  console.error('[PostgreSQL Pool Error]', err.message);
});

/**
 * Execute a parameterized SQL query using the connection pool.
 * @param {string} text
 * @param {unknown[]} [params]
 * @returns {Promise<import('pg').QueryResult>}
 */
export const query = async (text, params = []) => {
  try {
    return await pool.query(text, params);
  } catch (error) {
    console.error('[PostgreSQL Query Error]', {
      message: error.message,
      code: error.code,
    });
    throw error;
  }
};

/**
 * Execute a callback inside a PostgreSQL transaction.
 * Automatically commits on success and rolls back on error.
 * @template T
 * @param {(client: import('pg').PoolClient) => Promise<T>} callback
 * @returns {Promise<T>}
 */
export const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Verify PostgreSQL connectivity with a lightweight query.
 * @returns {Promise<{ connected: boolean, latencyMs?: number, error?: string }>}
 */
export const checkDatabaseConnection = async () => {
  const start = Date.now();
  try {
    await pool.query('SELECT 1 AS ok');
    return {
      connected: true,
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      connected: false,
      error: error.message,
    };
  }
};

export const closePool = async () => {
  await pool.end();
};
