import { env } from '../config/env.js';

const REDACTED_KEYS = new Set([
  'password',
  'passwordHash',
  'currentPassword',
  'newPassword',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'cookie',
  'secret',
  'jwtSecret',
  'x-webhook-secret',
  'x-csrf-token',
]);

export const redactSensitive = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redactSensitive);

  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    if (REDACTED_KEYS.has(key) || REDACTED_KEYS.has(key.toLowerCase())) {
      out[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      out[key] = redactSensitive(value);
    } else {
      out[key] = value;
    }
  }
  return out;
};

const emit = (level, message, meta = {}) => {
  if (env.nodeEnv === 'test') return;
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'swastik-interior-api',
    message,
    ...redactSensitive(meta),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
};

export const logger = {
  info: (message, meta) => emit('info', message, meta),
  warn: (message, meta) => emit('warn', message, meta),
  error: (message, meta) => emit('error', message, meta),
};

/**
 * Integration point for external error tracking (e.g., Sentry, Datadog).
 */
export const captureException = (err, context = {}) => {
  logger.error(err.message || 'Unhandled exception', {
    name: err.name,
    statusCode: err.statusCode || 500,
    ...context,
  });
};
