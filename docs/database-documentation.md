# Swastik Interior — Database Documentation

PostgreSQL 14+ accessed via manual parameterized SQL (`pg` pool). No ORM is used.

## Migrations (`database/migrations/`)
1. `001_initial_schema_migrations.sql` — `schema_migrations` tracking table
2. `002_auth_and_users.sql` — `roles`, `users`, `refresh_tokens`, `customer_profiles`, `business_profiles`, `addresses`
3. `003_products_and_categories.sql` — `categories`, `products`, `product_variants`, `product_images`
4. `004_inventory_warehouses_pricing.sql` — `warehouses`, `inventory` (`available_qty` generated column + non-negative constraints), `stock_movements`, `pricing_rules`
5. `005_cart_orders_wishlist.sql` — `carts`, `cart_items`, `orders`, `order_items`, `wishlists`
6. `006_b2b_quotations_and_credit.sql` — `business_profiles` credit columns, `quotations`, `quotation_items`, `credit_transactions`
7. `007_operations_and_fulfillment.sql` — `suppliers`, `purchase_orders`, `purchase_order_items`, `payments`, `refunds`, `deliveries`, `installation_appointments`, `custom_furniture_orders`, `warranties`, `return_requests`
8. `008_audit_logs_and_settings.sql` — `audit_logs`, `admin_settings`
9. `009_production_indexes.sql` — Composite indexes for orders, products, and payments

## Key Integrity Controls
- **Inventory**: `CHECK (physical_qty >= 0)`, `CHECK (reserved_qty >= 0)`, `CHECK (reserved_qty <= physical_qty)`, and row-level locking (`SELECT ... FOR UPDATE`) in transactions.
- **Auditability**: Every stock change creates a `stock_movements` row; credit charges/payments create `credit_transactions` rows; admin actions log to `audit_logs`.
- **Database Access Restrictions**: In production, create a dedicated least-privilege PostgreSQL role (`swastik_app`) granted only `SELECT, INSERT, UPDATE, DELETE` on application tables (no `SUPERUSER` or `CREATEDB`).
