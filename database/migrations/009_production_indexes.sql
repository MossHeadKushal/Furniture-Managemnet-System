-- Phase 9: Composite indexes for production query performance

CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_cat_active ON products(category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_payments_order_status ON payments(order_id, status);
