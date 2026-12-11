# Swastik Interior — Environment Variable Guide

Never commit `.env` or `.env.test` files to version control.

## Backend (`backend/.env`)
| Variable | Required in Prod | Description |
|---|---|---|
| `NODE_ENV` | Yes | `development`, `test`, or `production` |
| `PORT` | Yes | API port (default `4000`) |
| `CUSTOMER_FRONTEND_URL` | Yes | Allowed CORS origin for customer storefront |
| `ADMIN_FRONTEND_URL` | Yes | Allowed CORS origin for admin portal |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Yes | PostgreSQL connection parameters |
| `DB_POOL_MAX` | No | Max pool connections (default `10`) |
| `JWT_SECRET` | Yes | 32+ char random secret for 15m access tokens |
| `JWT_REFRESH_SECRET` | Yes | 32+ char random secret for 7d refresh tokens |
| `PAYMENT_WEBHOOK_SECRET` | Yes | Shared secret for `X-Webhook-Secret` header on `/payments/callback/:provider` |
| `ADMIN_FULL_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD` | Seed only | Used by `npm run seed:admin` |
| `CURRENCY` | No | Default `NPR` |

## Frontends (`customer-frontend/.env`, `admin-frontend/.env`)
| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend API base URL (e.g., `http://localhost:4000/api/v1`) |
| `VITE_APP_NAME` | Application title |
| `VITE_CURRENCY` | `NPR` |
