/**
 * Standardized API success response.
 */
export const sendSuccess = (res, { statusCode = 200, message = 'OK', data = null } = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};
