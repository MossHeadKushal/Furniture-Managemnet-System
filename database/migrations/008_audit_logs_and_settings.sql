-- Phase 8: Audit Logs and Admin Settings

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_role VARCHAR(50),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(120),
  details JSONB,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS admin_settings (
  key VARCHAR(100) PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO admin_settings (key, value, description) VALUES
  ('company_name', '"Swastik Interior"'::jsonb, 'Storefront & Invoice Company Name'),
  ('currency', '"NPR"'::jsonb, 'Default platform currency'),
  ('free_delivery_threshold_npr', '75000'::jsonb, 'Order subtotal threshold for complimentary delivery'),
  ('standard_delivery_charge_npr', '1500'::jsonb, 'Standard delivery charge below threshold'),
  ('default_low_stock_threshold', '5'::jsonb, 'Default low-stock alert quantity')
ON CONFLICT (key) DO NOTHING;
