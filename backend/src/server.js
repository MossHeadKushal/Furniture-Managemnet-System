import app from './app.js';
import { env } from './config/env.js';
import { checkDatabaseConnection, closePool } from './database/pool.js';

const startServer = async () => {
  const dbStatus = await checkDatabaseConnection();

  if (dbStatus.connected) {
    console.log(`[PostgreSQL] Connected (${dbStatus.latencyMs}ms)`);
  } else {
    console.warn(`[PostgreSQL] Not connected on startup: ${dbStatus.error}`);
  }

  const server = app.listen(env.port, () => {
    console.log(`[Server] Swastik Interior API running on http://localhost:${env.port}`);
    console.log(`[Server] Health endpoint: http://localhost:${env.port}/api/v1/health`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();
