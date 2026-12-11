import { AppError } from '../utils/AppError.js';

/**
 * 404 Not Found handler for unmatched routes.
 */
export const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};
