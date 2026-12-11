# Swastik Interior — Testing Guide

Backend integration tests use Jest + Supertest against an isolated PostgreSQL test database (`swastik_interior_test`, configured in `backend/.env.test`).

## Setup Isolated Test Database
```bash
createdb -h localhost -U postgres swastik_interior_test
cd backend
cp .env.test.example .env.test
npm run migrate:test
npm run seed:admin:test
```

## Run Full Test Suite
```bash
cd backend && npm test
```

## Test Suites (`backend/tests/`)
- `health.test.js` — Health check & 404 handler
- `auth.test.js` — Registration, duplicate constraints, login, expired token, CSRF/refresh rotation, logout, role restrictions, business approval
- `products.test.js` — Category & product CRUD, variants, SKU uniqueness, image MIME/signature validation, search & filters
- `inventoryAndPricing.test.js` — Warehouses, stock adjustments, concurrent `SELECT FOR UPDATE` sale deductions, transfers, retail/wholesale/negotiated pricing
- `ordersAndCart.test.js` — Addresses, wishlist, cart recalculation, idempotent order placement, stock reservation
- `b2bWholesale.test.js` — Pending business gating, wholesale catalog, quotation workflow & conversion, credit limits
- `operationsAndFulfillment.test.js` — Suppliers, PO partial/full receipt, partial payments, webhook secret verification, refunds, deliveries, installations, warranties, returns
- `reportsAndAdmin.test.js` — SQL-aggregated KPIs, date filters, sales/inventory/customer/order reports, staff, roles, audit logs, settings
