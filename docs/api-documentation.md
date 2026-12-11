# Swastik Interior — API Documentation (`/api/v1`)

All endpoints return JSON in the format `{ success: boolean, message: string, data?: object }`.

## Health & Monitoring
- `GET /api/v1/health` — Returns application status, memory RSS, and PostgreSQL connection/pool metrics.

## Authentication & Users
- `POST /api/v1/auth/register` — Customer registration (`fullName`, `email` and/or `phone`, `password`).
- `POST /api/v1/auth/login` — Login with `identifier` (email or phone) and `password`. Sets HttpOnly `refresh_token` and `csrf_token` cookies.
- `POST /api/v1/auth/refresh` — Rotates refresh token (requires `csrf_token` cookie + `X-CSRF-Token` header).
- `POST /api/v1/auth/logout` — Revokes refresh token and clears cookies (CSRF-protected).
- `GET /api/v1/auth/me` — Current authenticated user (`Bearer` token).
- `GET /api/v1/users/profile` | `PATCH /api/v1/users/profile` — Profile & password management.
- `GET /api/v1/addresses` | `POST /api/v1/addresses` | `PUT /api/v1/addresses/:id` | `DELETE /api/v1/addresses/:id`
- `GET /api/v1/wishlist` | `POST /api/v1/wishlist` | `DELETE /api/v1/wishlist/:productId`

## Catalog, Inventory & Pricing
- `GET /api/v1/categories` | `POST /api/v1/categories` | `PUT /api/v1/categories/:id` | `DELETE /api/v1/categories/:id`
- `GET /api/v1/products` (supports `page`, `limit`, `search`, `categoryId`, `categorySlug`, `minPrice`, `maxPrice`, `material`, `productType`, `isActive`, `sort`)
- `GET /api/v1/products/:id` | `POST /api/v1/products` | `PUT /api/v1/products/:id` | `DELETE /api/v1/products/:id`
- `GET /api/v1/products/:id/variants` | `POST /api/v1/products/:id/variants` | `PUT /api/v1/variants/:id` | `DELETE /api/v1/variants/:id`
- `POST /api/v1/products/:id/images` | `PATCH /api/v1/products/:id/images/:imageId` | `DELETE /api/v1/products/:id/images/:imageId`
- `GET /api/v1/warehouses` | `POST /api/v1/warehouses` | `PUT /api/v1/warehouses/:id`
- `GET /api/v1/inventory` | `GET /api/v1/inventory/movements` | `GET /api/v1/inventory/:variantId` | `POST /api/v1/inventory/adjust` | `POST /api/v1/inventory/transfer`
- `GET /api/v1/pricing/:variantId` | `POST /api/v1/pricing` | `PUT /api/v1/pricing/:id`

## B2C Cart & Orders
- `GET /api/v1/cart` | `POST /api/v1/cart/items` | `PATCH /api/v1/cart/items/:itemId` | `DELETE /api/v1/cart/items/:itemId` | `DELETE /api/v1/cart`
- `POST /api/v1/orders` (supports `Idempotency-Key` header, recalculates prices on backend, reserves stock)
- `GET /api/v1/orders` | `GET /api/v1/orders/:id`

## B2B Wholesale Portal
- `POST /api/v1/business/register` | `GET /api/v1/business/profile` | `GET /api/v1/business/status`
- `GET /api/v1/b2b/dashboard` | `GET /api/v1/b2b/catalog` | `GET /api/v1/b2b/orders`
- `GET /api/v1/b2b/quotations` | `POST /api/v1/b2b/quotations` | `GET /api/v1/b2b/quotations/:id` | `PATCH /api/v1/b2b/quotations/:id/respond`

## Operations, Payments, Fulfillment & Reporting
- `GET /api/v1/suppliers` | `GET /api/v1/suppliers/:id` | `POST /api/v1/suppliers` | `PUT /api/v1/suppliers/:id`
- `GET /api/v1/purchase-orders` | `GET /api/v1/purchase-orders/:id` | `POST /api/v1/purchase-orders` | `PATCH /api/v1/purchase-orders/:id/status` | `POST /api/v1/purchase-orders/:id/receive`
- `GET /api/v1/payments` | `POST /api/v1/payments` | `POST /api/v1/payments/:id/confirm` | `POST /api/v1/payments/:id/refund` | `POST /api/v1/payments/callback/:provider` (requires `X-Webhook-Secret`)
- `GET /api/v1/deliveries` | `POST /api/v1/deliveries` | `PATCH /api/v1/deliveries/:id/status`
- `GET/POST/PATCH /api/v1/fulfillment/installations`, `custom-orders`, `warranties`, `returns`
- `GET /api/v1/reports/overview`, `sales`, `inventory`, `customers`, `orders`
- `GET/PATCH /api/v1/admin/businesses`, `business/:id/approval`, `business/:id/credit`, `quotations`, `orders`, `staff`, `roles`, `audit-logs`, `settings`
