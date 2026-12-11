import { env } from '../config/env.js';
import { captureException } from '../utils/logger.js';

/**
 * Central Express error handling middleware.
 */
export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError && env.nodeEnv !== 'test') {
    captureException(err, {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
    });
  }

  res.status(statusCode).json({
    success: false,
    message: isServerError && env.nodeEnv === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error',
    ...(err.details ? { details: err.details } : {}),
    ...(env.nodeEnv === 'development' && isServerError ? { stack: err.stack } : {}),
  });
};
