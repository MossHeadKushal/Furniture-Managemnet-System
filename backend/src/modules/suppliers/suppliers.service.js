import { query } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

const formatSupplier = (row) => ({
  id: row.id,
  name: row.name,
  code: row.code,
  contactName: row.contact_name,
  phone: row.phone,
  email: row.email,
  address: row.address,
  city: row.city,
  suppliedProducts: row.supplied_products,
  status: row.status,
  notes: row.notes,
  poCount: Number(row.po_count || 0),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const listSuppliers = async ({ status } = {}) => {
  const params = [];
  let whereSql = '';
  if (status && ['active', 'inactive'].includes(status)) {
    params.push(status);
    whereSql = 'WHERE s.status = $1';
  }

  const res = await query(
    `SELECT s.*, COUNT(po.id)::int AS po_count
     FROM suppliers s
     LEFT JOIN purchase_orders po ON po.supplier_id = s.id
     ${whereSql}
     GROUP BY s.id
     ORDER BY s.status ASC, s.name ASC`,
    params
  );

  return res.rows.map(formatSupplier);
};

export const getSupplierWithHistory = async (id) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid supplier ID', 400);
  }

  const res = await query('SELECT * FROM suppliers WHERE id = $1 LIMIT 1', [numericId]);
  if (res.rowCount === 0) {
    throw new AppError('Supplier not found', 404);
  }

  const poRes = await query(
    `SELECT id, po_number, status, total_cost, expected_delivery_date, created_at
     FROM purchase_orders
     WHERE supplier_id = $1
     ORDER BY created_at DESC`,
    [numericId]
  );

  return {
    ...formatSupplier(res.rows[0]),
    purchaseOrders: poRes.rows.map((po) => ({
      id: po.id,
      poNumber: po.po_number,
      status: po.status,
      totalCost: Number(po.total_cost),
      expectedDeliveryDate: po.expected_delivery_date,
      createdAt: po.created_at,
    })),
  };
};

export const createSupplier = async (payload) => {
  const code = payload.code.trim().toUpperCase();
  const dup = await query('SELECT id FROM suppliers WHERE UPPER(code) = $1 LIMIT 1', [code]);
  if (dup.rowCount > 0) {
    throw new AppError(`Supplier code "${code}" already exists`, 409);
  }

  const res = await query(
    `INSERT INTO suppliers (
       name, code, contact_name, phone, email, address, city, supplied_products, status, notes
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [
      payload.name,
      code,
      payload.contactName,
      payload.phone,
      payload.email || null,
      payload.address,
      payload.city || null,
      payload.suppliedProducts || null,
      payload.status || 'active',
      payload.notes || null,
    ]
  );

  return formatSupplier(res.rows[0]);
};

export const updateSupplier = async (id, payload) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid supplier ID', 400);
  }

  const existingRes = await query('SELECT * FROM suppliers WHERE id = $1 LIMIT 1', [numericId]);
  if (existingRes.rowCount === 0) {
    throw new AppError('Supplier not found', 404);
  }
  const existing = existingRes.rows[0];

  const nextCode = payload.code ? payload.code.trim().toUpperCase() : existing.code;
  if (nextCode !== existing.code) {
    const dup = await query('SELECT id FROM suppliers WHERE UPPER(code) = $1 AND id <> $2 LIMIT 1', [
      nextCode,
      numericId,
    ]);
    if (dup.rowCount > 0) {
      throw new AppError(`Supplier code "${nextCode}" already exists`, 409);
    }
  }

  const res = await query(
    `UPDATE suppliers
     SET name = $1,
         code = $2,
         contact_name = $3,
         phone = $4,
         email = $5,
         address = $6,
         city = $7,
         supplied_products = $8,
         status = $9,
         notes = $10,
         updated_at = NOW()
     WHERE id = $11
     RETURNING *`,
    [
      payload.name ?? existing.name,
      nextCode,
      payload.contactName ?? existing.contact_name,
      payload.phone ?? existing.phone,
      payload.email !== undefined ? payload.email || null : existing.email,
      payload.address ?? existing.address,
      payload.city !== undefined ? payload.city : existing.city,
      payload.suppliedProducts !== undefined ? payload.suppliedProducts : existing.supplied_products,
      payload.status ?? existing.status,
      payload.notes !== undefined ? payload.notes : existing.notes,
      numericId,
    ]
  );

  return formatSupplier(res.rows[0]);
};
