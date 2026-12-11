import { env } from '../../config/env.js';
import { checkDatabaseConnection, pool } from '../../database/pool.js';

export const getHealthStatus = async () => {
  const dbStatus = await checkDatabaseConnection();
  const mem = process.memoryUsage();

  return {
    status: dbStatus.connected ? 'ok' : 'degraded',
    service: 'swastik-interior-api',
    environment: env.nodeEnv,
    currency: env.currency,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
    timestamp: new Date().toISOString(),
    database: {
      status: dbStatus.connected ? 'connected' : 'disconnected',
      ...(dbStatus.latencyMs !== undefined ? { latencyMs: dbStatus.latencyMs } : {}),
      ...(dbStatus.error && env.nodeEnv !== 'production' ? { error: dbStatus.error } : {}),
      pool: {
        total: pool.totalCount,
        idle: pool.idleCount,
        waiting: pool.waitingCount,
      },
    },
  };
};
