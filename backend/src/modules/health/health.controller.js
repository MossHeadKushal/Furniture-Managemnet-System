import { asyncHandler } from '../../utils/asyncHandler.js';
import { getHealthStatus } from './health.service.js';

export const checkHealth = asyncHandler(async (_req, res) => {
  const health = await getHealthStatus();
  const isHealthy = health.database.status === 'connected';

  return res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy
      ? 'Swastik Interior API and PostgreSQL are healthy'
      : 'Swastik Interior API is running, but PostgreSQL is unavailable',
    data: health,
  });
});
