import dotenv from 'dotenv';

const envPath = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: envPath });

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv === 'production') {
  const required = ['JWT_SECRET', 'JWT_REFRESH_SECRET', 'DB_PASSWORD', 'PAYMENT_WEBHOOK_SECRET'];
  for (const key of required) {
    if (!process.env[key] || process.env[key].includes('change_this') || process.env[key].length < 16) {
      throw new Error(`Unsafe or missing production environment variable: ${key}`);
    }
  }
}

export const env = {
  nodeEnv,
  port: toInt(process.env.PORT, 4000),
  customerFrontendUrl: process.env.CUSTOMER_FRONTEND_URL || 'http://localhost:5173',
  adminFrontendUrl: process.env.ADMIN_FRONTEND_URL || 'http://localhost:5174',
  currency: process.env.CURRENCY || 'NPR',
  paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || 'dev_webhook_secret_change_in_prod',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: toInt(process.env.DB_PORT, 5432),
    database: process.env.DB_NAME || 'swastik_interior',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    max: toInt(process.env.DB_POOL_MAX, 10),
    idleTimeoutMillis: toInt(process.env.DB_IDLE_TIMEOUT_MS, 30000),
    connectionTimeoutMillis: toInt(process.env.DB_CONNECTION_TIMEOUT_MS, 5000),
  },
  jwt: {
    accessSecret: process.env.JWT_SECRET || 'dev_phase2_access_secret_key_change_in_prod',
    refreshSecret:
      process.env.JWT_REFRESH_SECRET || 'dev_phase2_refresh_secret_key_change_in_prod',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: toInt(process.env.SMTP_PORT, 465),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@swastikinterior.com.np',
  },
  sms: {
    apiUrl: process.env.SMS_API_URL || '',
    apiToken: process.env.SMS_API_TOKEN || '',
    from: process.env.SMS_FROM || 'Swastik',
  },
};
