import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

const formatInventoryRow = (row) => ({
  id: row.id,
  variantId: row.variant_id,
  sku: row.sku,
  variantName: row.variant_name,
  productId: row.product_id,
  productName: row.product_name,
  warehouseId: row.warehouse_id,
  warehouseName: row.warehouse_name,
  warehouseCode: row.warehouse_code,
  physicalQty: row.physical_qty,
  reservedQty: row.reserved_qty,
  availableQty: row.available_qty,
  reorderLevel: row.reorder_level,
  updatedAt: row.updated_at,
});

const formatMovementRow = (row) => ({
  id: row.id,
  variantId: row.variant_id,
  sku: row.sku,
  variantName: row.variant_name,
  productName: row.product_name,
  warehouseId: row.warehouse_id,
  warehouseName: row.warehouse_name,
  movementType: row.movement_type,
  quantityChange: row.quantity_change,
  previousPhysicalQty: row.previous_physical_qty,
  newPhysicalQty: row.new_physical_qty,
  previousReservedQty: row.previous_reserved_qty,
  newReservedQty: row.new_reserved_qty,
  reason: row.reason,
  referenceType: row.reference_type,
  referenceId: row.reference_id,
  createdBy: row.created_by,
  createdByName: row.created_by_name || null,
  createdAt: row.created_at,
});

const lockOrCreateInventoryRow = async (client, variantId, warehouseId) => {
  await client.query(
    `INSERT INTO inventory (variant_id, warehouse_id, physical_qty, reserved_qty)
     VALUES ($1, $2, 0, 0)
     ON CONFLICT (variant_id, warehouse_id) DO NOTHING`,
    [variantId, warehouseId]
  );

  const res = await client.query(
    `SELECT * FROM inventory
     WHERE variant_id = $1 AND warehouse_id = $2
     FOR UPDATE`,
    [variantId, warehouseId]
  );
  return res.rows[0];
};

export const listInventory = async ({ warehouseId, variantId, search } = {}) => {
  const conditions = [];
  const params = [];

  if (warehouseId) {
    params.push(Number.parseInt(warehouseId, 10));
    conditions.push(`i.warehouse_id = $${params.length}`);
  }
  if (variantId) {
    params.push(Number.parseInt(variantId, 10));
    conditions.push(`i.variant_id = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(pv.sku ILIKE $${params.length} OR pv.variant_name ILIKE $${params.length} OR p.name ILIKE $${params.length})`
    );
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query(
    `SELECT i.*,
            pv.sku, pv.variant_name, pv.product_id,
            p.name AS product_name,
            w.name AS warehouse_name, w.code AS warehouse_code
     FROM inventory i
     JOIN product_variants pv ON pv.id = i.variant_id
     JOIN products p ON p.id = pv.product_id
     JOIN warehouses w ON w.id = i.warehouse_id
     ${whereSql}
     ORDER BY p.name ASC, pv.variant_name ASC, w.name ASC`,
    params
  );

  return res.rows.map(formatInventoryRow);
};

export const getVariantInventorySummary = async (variantId, includeWarehouses = false) => {
  const numericId = Number.parseInt(variantId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid variant ID', 400);
  }

  const variantCheck = await query(
    'SELECT id, sku, variant_name FROM product_variants WHERE id = $1 LIMIT 1',
    [numericId]
  );
  if (variantCheck.rowCount === 0) {
    throw new AppError('Product variant not found', 404);
  }

  const aggRes = await query(
    `SELECT COALESCE(SUM(i.physical_qty), 0)::int AS physical_qty,
            COALESCE(SUM(i.reserved_qty), 0)::int AS reserved_qty,
            COALESCE(SUM(i.available_qty), 0)::int AS available_qty
     FROM inventory i
     JOIN warehouses w ON w.id = i.warehouse_id
     WHERE i.variant_id = $1 AND w.is_active = TRUE`,
    [numericId]
  );

  const summary = aggRes.rows[0];
  const result = {
    variantId: numericId,
    sku: variantCheck.rows[0].sku,
    variantName: variantCheck.rows[0].variant_name,
    physicalQty: summary.physical_qty,
    reservedQty: summary.reserved_qty,
    availableQty: summary.available_qty,
    inStock: summary.available_qty > 0,
  };

  if (includeWarehouses) {
    result.warehouses = await listInventory({ variantId: numericId });
  }

  return result;
};

export const listStockMovements = async ({
  variantId,
  warehouseId,
  movementType,
  page = 1,
  limit = 25,
} = {}) => {
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 25));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  const params = [];

  if (variantId) {
    params.push(Number.parseInt(variantId, 10));
    conditions.push(`sm.variant_id = $${params.length}`);
  }
  if (warehouseId) {
    params.push(Number.parseInt(warehouseId, 10));
    conditions.push(`sm.warehouse_id = $${params.length}`);
  }
  if (movementType) {
    params.push(movementType);
    conditions.push(`sm.movement_type = $${params.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await query(
    `SELECT COUNT(*)::int AS total FROM stock_movements sm ${whereSql}`,
    params
  );

  params.push(limitNum, offset);
  const res = await query(
    `SELECT sm.*,
            pv.sku, pv.variant_name,
            p.name AS product_name,
            w.name AS warehouse_name,
            u.full_name AS created_by_name
     FROM stock_movements sm
     JOIN product_variants pv ON pv.id = sm.variant_id
     JOIN products p ON p.id = pv.product_id
     JOIN warehouses w ON w.id = sm.warehouse_id
     LEFT JOIN users u ON u.id = sm.created_by
     ${whereSql}
     ORDER BY sm.created_at DESC, sm.id DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    movements: res.rows.map(formatMovementRow),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: countRes.rows[0].total,
      totalPages: Math.max(1, Math.ceil(countRes.rows[0].total / limitNum)),
    },
  };
};

export const applyStockMovementInTx = async (
  client,
  { variantId, warehouseId, movementType, quantity, reason, referenceType, referenceId, userId = null }
) => {
  const variantCheck = await client.query('SELECT id FROM product_variants WHERE id = $1 LIMIT 1', [
    variantId,
  ]);
  if (variantCheck.rowCount === 0) {
    throw new AppError('Product variant not found', 404);
  }

  const warehouseCheck = await client.query(
    'SELECT id, is_active FROM warehouses WHERE id = $1 LIMIT 1',
    [warehouseId]
  );
  if (warehouseCheck.rowCount === 0) {
    throw new AppError('Warehouse not found', 404);
  }
  if (!warehouseCheck.rows[0].is_active) {
    throw new AppError('Cannot modify inventory in an inactive warehouse', 400);
  }

  // Lock row before checking duplicate deductions or quantities
  const inv = await lockOrCreateInventoryRow(client, variantId, warehouseId);

  if (movementType === 'sale' || movementType === 'reservation') {
    const dupRes = await client.query(
      `SELECT id FROM stock_movements
       WHERE variant_id = $1 AND warehouse_id = $2
         AND movement_type = $3 AND reference_type = $4 AND reference_id = $5
       LIMIT 1`,
      [variantId, warehouseId, movementType, referenceType, referenceId]
    );
    if (dupRes.rowCount > 0) {
      throw new AppError(
        `Duplicate ${movementType} prevented for ${referenceType}:${referenceId}`,
        409
      );
    }
  }

  const prevPhysical = inv.physical_qty;
  const prevReserved = inv.reserved_qty;
  const prevAvailable = prevPhysical - prevReserved;

  let newPhysical = prevPhysical;
  let newReserved = prevReserved;
  let signedChange = quantity;

  switch (movementType) {
    case 'purchase':
    case 'return': {
      if (quantity <= 0) {
        throw new AppError(`${movementType} quantity must be positive`, 400);
      }
      newPhysical += quantity;
      break;
    }
    case 'sale': {
      if (quantity <= 0) {
        throw new AppError('Sale quantity must be positive', 400);
      }
      if (prevAvailable < quantity) {
        throw new AppError(
          `Insufficient available stock (available: ${prevAvailable}, requested: ${quantity})`,
          409
        );
      }
      newPhysical -= quantity;
      signedChange = -quantity;
      break;
    }
    case 'adjustment': {
      newPhysical += quantity;
      if (newPhysical < 0) {
        throw new AppError('Adjustment would result in negative physical inventory', 409);
      }
      if (newPhysical < prevReserved) {
        throw new AppError(
          `Adjustment cannot reduce physical quantity (${newPhysical}) below reserved quantity (${prevReserved})`,
          409
        );
      }
      break;
    }
    case 'reservation': {
      if (quantity <= 0) {
        throw new AppError('Reservation quantity must be positive', 400);
      }
      if (prevAvailable < quantity) {
        throw new AppError(
          `Insufficient available stock to reserve (available: ${prevAvailable}, requested: ${quantity})`,
          409
        );
      }
      newReserved += quantity;
      break;
    }
    case 'release': {
      if (quantity <= 0) {
        throw new AppError('Release quantity must be positive', 400);
      }
      if (prevReserved < quantity) {
        throw new AppError(
          `Cannot release more than reserved quantity (reserved: ${prevReserved}, requested: ${quantity})`,
          409
        );
      }
      newReserved -= quantity;
      signedChange = -quantity;
      break;
    }
    default:
      throw new AppError(`Unsupported movement type: ${movementType}`, 400);
  }

  const updatedInvRes = await client.query(
    `UPDATE inventory
     SET physical_qty = $1, reserved_qty = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [newPhysical, newReserved, inv.id]
  );

  const movementRes = await client.query(
    `INSERT INTO stock_movements (
       variant_id, warehouse_id, movement_type, quantity_change,
       previous_physical_qty, new_physical_qty,
       previous_reserved_qty, new_reserved_qty,
       reason, reference_type, reference_id, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING *`,
    [
      variantId,
      warehouseId,
      movementType,
      signedChange,
      prevPhysical,
      newPhysical,
      prevReserved,
      newReserved,
      reason,
      referenceType,
      referenceId,
      userId,
    ]
  );

  return {
    inventory: updatedInvRes.rows[0],
    movement: movementRes.rows[0],
  };
};

export const adjustInventory = async (payload, userId) => {
  return withTransaction((client) =>
    applyStockMovementInTx(client, { ...payload, userId })
  );
};

export const transferInventory = async (
  { variantId, fromWarehouseId, toWarehouseId, quantity, reason, referenceId },
  userId
) => {
  if (fromWarehouseId === toWarehouseId) {
    throw new AppError('Source and destination warehouses must be different', 400);
  }

  return withTransaction(async (client) => {
    const variantCheck = await client.query('SELECT id FROM product_variants WHERE id = $1 LIMIT 1', [
      variantId,
    ]);
    if (variantCheck.rowCount === 0) {
      throw new AppError('Product variant not found', 404);
    }

    const whRes = await client.query(
      'SELECT id, is_active FROM warehouses WHERE id = ANY($1::int[])',
      [[fromWarehouseId, toWarehouseId]]
    );
    if (whRes.rowCount !== 2) {
      throw new AppError('One or both warehouses were not found', 404);
    }
    if (whRes.rows.some((w) => !w.is_active)) {
      throw new AppError('Both source and destination warehouses must be active', 400);
    }

    // Lock both inventory rows in ascending warehouse_id order to prevent deadlocks
    const firstId = Math.min(fromWarehouseId, toWarehouseId);
    const secondId = Math.max(fromWarehouseId, toWarehouseId);
    const firstInv = await lockOrCreateInventoryRow(client, variantId, firstId);
    const secondInv = await lockOrCreateInventoryRow(client, variantId, secondId);

    const fromInv = fromWarehouseId === firstId ? firstInv : secondInv;
    const toInv = toWarehouseId === firstId ? firstInv : secondInv;

    const fromAvailable = fromInv.physical_qty - fromInv.reserved_qty;
    if (fromAvailable < quantity) {
      throw new AppError(
        `Insufficient available stock in source warehouse (available: ${fromAvailable}, requested: ${quantity})`,
        409
      );
    }

    const fromNewPhysical = fromInv.physical_qty - quantity;
    const toNewPhysical = toInv.physical_qty + quantity;

    const updatedFrom = await client.query(
      'UPDATE inventory SET physical_qty = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [fromNewPhysical, fromInv.id]
    );

    const updatedTo = await client.query(
      'UPDATE inventory SET physical_qty = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [toNewPhysical, toInv.id]
    );

    await client.query(
      `INSERT INTO stock_movements (
         variant_id, warehouse_id, movement_type, quantity_change,
         previous_physical_qty, new_physical_qty,
         previous_reserved_qty, new_reserved_qty,
         reason, reference_type, reference_id, created_by
       )
       VALUES ($1, $2, 'transfer_out', $3, $4, $5, $6, $7, $8, 'warehouse_transfer', $9, $10)`,
      [
        variantId,
        fromWarehouseId,
        -quantity,
        fromInv.physical_qty,
        fromNewPhysical,
        fromInv.reserved_qty,
        fromInv.reserved_qty,
        reason,
        referenceId,
        userId,
      ]
    );

    await client.query(
      `INSERT INTO stock_movements (
         variant_id, warehouse_id, movement_type, quantity_change,
         previous_physical_qty, new_physical_qty,
         previous_reserved_qty, new_reserved_qty,
         reason, reference_type, reference_id, created_by
       )
       VALUES ($1, $2, 'transfer_in', $3, $4, $5, $6, $7, $8, 'warehouse_transfer', $9, $10)`,
      [
        variantId,
        toWarehouseId,
        quantity,
        toInv.physical_qty,
        toNewPhysical,
        toInv.reserved_qty,
        toInv.reserved_qty,
        reason,
        referenceId,
        userId,
      ]
    );

    return {
      fromInventory: updatedFrom.rows[0],
      toInventory: updatedTo.rows[0],
    };
  });
};

export const listSimpleInventory = async ({ search } = {}) => {
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(pv.sku ILIKE $${params.length} OR pv.variant_name ILIKE $${params.length} OR p.name ILIKE $${params.length} OR c.name ILIKE $${params.length})`
    );
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query(
    `SELECT pv.id AS variant_id,
            pv.sku,
            pv.variant_name,
            pv.is_active AS variant_active,
            p.id AS product_id,
            p.name AS product_name,
            p.is_active AS product_active,
            c.name AS category_name,
            (SELECT pi.url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.display_order ASC, pi.id ASC LIMIT 1) AS primary_image,
            COALESCE(SUM(i.physical_qty), 0)::int AS physical_qty,
            COALESCE(SUM(i.reserved_qty), 0)::int AS reserved_qty,
            COALESCE(SUM(i.available_qty), 0)::int AS available_qty
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN inventory i ON i.variant_id = pv.id
     ${whereSql}
     GROUP BY pv.id, p.id, c.name
     ORDER BY p.name ASC, pv.variant_name ASC`,
    params
  );

  return res.rows.map((row) => ({
    variantId: row.variant_id,
    sku: row.sku,
    variantName: row.variant_name,
    variantActive: row.variant_active,
    productId: row.product_id,
    productName: row.product_name,
    productActive: row.product_active,
    categoryName: row.category_name || 'Uncategorized',
    primaryImage: row.primary_image || null,
    physicalQty: row.physical_qty,
    reservedQty: row.reserved_qty,
    availableQty: row.available_qty,
  }));
};

export const setVariantStock = async ({ variantId, quantity }, userId) => {
  return withTransaction(async (client) => {
    const whRes = await client.query(
      `SELECT id FROM warehouses WHERE is_active = TRUE
       ORDER BY CASE WHEN code = 'KTM-MAIN' THEN 0 ELSE 1 END, id ASC
       LIMIT 1`
    );
    if (whRes.rowCount === 0) {
      throw new AppError('No active warehouse found to store stock', 400);
    }
    const primaryWarehouseId = whRes.rows[0].id;

    const existingRows = await client.query(
      `SELECT warehouse_id, physical_qty, reserved_qty FROM inventory WHERE variant_id = $1 FOR UPDATE`,
      [variantId]
    );

    const targetRow = existingRows.rows.find((r) => r.warehouse_id === primaryWarehouseId);
    const otherPhysical = existingRows.rows
      .filter((r) => r.warehouse_id !== primaryWarehouseId)
      .reduce((sum, r) => sum + Number(r.physical_qty || 0), 0);
    const totalReserved = existingRows.rows.reduce((sum, r) => sum + Number(r.reserved_qty || 0), 0);

    if (quantity < totalReserved) {
      throw new AppError(
        `Cannot set physical stock below reserved quantity (${totalReserved})`,
        400
      );
    }

    const desiredPrimaryPhysical = Math.max(0, quantity - otherPhysical);
    const currentPrimaryPhysical = targetRow ? Number(targetRow.physical_qty || 0) : 0;
    const delta = desiredPrimaryPhysical - currentPrimaryPhysical;

    if (delta === 0) {
      return { variantId, physicalQty: quantity, unchanged: true };
    }

    return applyStockMovementInTx(client, {
      variantId,
      warehouseId: primaryWarehouseId,
      movementType: 'adjustment',
      quantity: delta,
      reason: 'Manual stock update',
      referenceType: 'manual_entry',
      referenceId: `INV-${Date.now()}`,
      userId,
    });
  });
};
