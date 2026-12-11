-- Phase 4: Warehouses, Inventory, Stock Movements, and Pricing Rules

CREATE TABLE IF NOT EXISTS warehouses (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  phone VARCHAR(30),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory (
  id SERIAL PRIMARY KEY,
  variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  physical_qty INTEGER NOT NULL DEFAULT 0 CHECK (physical_qty >= 0),
  reserved_qty INTEGER NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
  available_qty INTEGER GENERATED ALWAYS AS (physical_qty - reserved_qty) STORED,
  reorder_level INTEGER NOT NULL DEFAULT 5 CHECK (reorder_level >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_inventory_variant_warehouse UNIQUE (variant_id, warehouse_id),
  CONSTRAINT chk_inventory_reserved_lte_physical CHECK (reserved_qty <= physical_qty)
);

CREATE INDEX IF NOT EXISTS idx_inventory_variant_id ON inventory(variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_warehouse_id ON inventory(warehouse_id);

CREATE TABLE IF NOT EXISTS stock_movements (
  id SERIAL PRIMARY KEY,
  variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  movement_type VARCHAR(30) NOT NULL CHECK (
    movement_type IN (
      'purchase',
      'sale',
      'return',
      'adjustment',
      'reservation',
      'release',
      'transfer_in',
      'transfer_out'
    )
  ),
  quantity_change INTEGER NOT NULL CHECK (quantity_change <> 0),
  previous_physical_qty INTEGER NOT NULL,
  new_physical_qty INTEGER NOT NULL,
  previous_reserved_qty INTEGER NOT NULL,
  new_reserved_qty INTEGER NOT NULL,
  reason VARCHAR(255) NOT NULL,
  reference_type VARCHAR(80) NOT NULL,
  reference_id VARCHAR(120) NOT NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_variant_id ON stock_movements(variant_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_warehouse_id ON stock_movements(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_type ON stock_movements(movement_type);
CREATE INDEX IF NOT EXISTS idx_stock_movements_reference ON stock_movements(reference_type, reference_id);

CREATE TABLE IF NOT EXISTS pricing_rules (
  id SERIAL PRIMARY KEY,
  variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  rule_type VARCHAR(30) NOT NULL CHECK (rule_type IN ('wholesale_tier', 'business_specific')),
  business_profile_id INTEGER REFERENCES business_profiles(id) ON DELETE CASCADE,
  min_qty INTEGER NOT NULL DEFAULT 1 CHECK (min_qty >= 1),
  max_qty INTEGER CHECK (max_qty IS NULL OR max_qty >= min_qty),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_pricing_rule_business CHECK (
    (rule_type = 'business_specific' AND business_profile_id IS NOT NULL)
    OR (rule_type = 'wholesale_tier' AND business_profile_id IS NULL)
  ),
  CONSTRAINT chk_pricing_rule_dates CHECK (
    ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at
  )
);

CREATE INDEX IF NOT EXISTS idx_pricing_rules_variant_id ON pricing_rules(variant_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_business_id ON pricing_rules(business_profile_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_type_active ON pricing_rules(rule_type, is_active);
