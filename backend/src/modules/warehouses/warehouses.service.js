import { query } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

const formatWarehouse = (row) => ({
  id: row.id,
  name: row.name,
  code: row.code,
  address: row.address,
  city: row.city,
  phone: row.phone,
  isActive: row.is_active,
  totalPhysicalQty: Number(row.total_physical_qty || 0),
  totalAvailableQty: Number(row.total_available_qty || 0),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const listWarehouses = async ({ activeOnly = false } = {}) => {
  const whereClause = activeOnly ? 'WHERE w.is_active = TRUE' : '';

  const res = await query(
    `SELECT w.*,
            COALESCE(SUM(i.physical_qty), 0)::int AS total_physical_qty,
            COALESCE(SUM(i.available_qty), 0)::int AS total_available_qty
     FROM warehouses w
     LEFT JOIN inventory i ON i.warehouse_id = w.id
     ${whereClause}
     GROUP BY w.id
     ORDER BY w.is_active DESC, w.name ASC`
  );

  return res.rows.map(formatWarehouse);
};

export const createWarehouse = async (payload) => {
  const code = payload.code.trim().toUpperCase();
  const dup = await query('SELECT id FROM warehouses WHERE UPPER(code) = $1 LIMIT 1', [code]);
  if (dup.rowCount > 0) {
    throw new AppError(`Warehouse code "${code}" already exists`, 409);
  }

  const res = await query(
    `INSERT INTO warehouses (name, code, address, city, phone, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      payload.name,
      code,
      payload.address,
      payload.city,
      payload.phone ?? null,
      payload.isActive ?? true,
    ]
  );

  return formatWarehouse(res.rows[0]);
};

export const updateWarehouse = async (id, payload) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid warehouse ID', 400);
  }

  const existingRes = await query('SELECT * FROM warehouses WHERE id = $1 LIMIT 1', [numericId]);
  if (existingRes.rowCount === 0) {
    throw new AppError('Warehouse not found', 404);
  }
  const existing = existingRes.rows[0];

  const nextCode = payload.code ? payload.code.trim().toUpperCase() : existing.code;
  if (nextCode !== existing.code) {
    const dup = await query(
      'SELECT id FROM warehouses WHERE UPPER(code) = $1 AND id <> $2 LIMIT 1',
      [nextCode, numericId]
    );
    if (dup.rowCount > 0) {
      throw new AppError(`Warehouse code "${nextCode}" already exists`, 409);
    }
  }

  const res = await query(
    `UPDATE warehouses
     SET name = $1,
         code = $2,
         address = $3,
         city = $4,
         phone = $5,
         is_active = $6,
         updated_at = NOW()
     WHERE id = $7
     RETURNING *`,
    [
      payload.name ?? existing.name,
      nextCode,
      payload.address ?? existing.address,
      payload.city ?? existing.city,
      payload.phone !== undefined ? payload.phone : existing.phone,
      payload.isActive !== undefined ? payload.isActive : existing.is_active,
      numericId,
    ]
  );

  return formatWarehouse(res.rows[0]);
};
