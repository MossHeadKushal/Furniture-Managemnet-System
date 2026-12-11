import crypto from 'node:crypto';
import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';
import { applyStockMovementInTx } from '../inventory/inventory.service.js';

const generatePoNumber = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PO-${y}${m}${d}-${rand}`;
};

const formatPo = (row, items = []) => ({
  id: row.id,
  poNumber: row.po_number,
  supplierId: row.supplier_id,
  supplierName: row.supplier_name || null,
  warehouseId: row.warehouse_id,
  warehouseName: row.warehouse_name || null,
  status: row.status,
  expectedDeliveryDate: row.expected_delivery_date,
  totalCost: Number(row.total_cost),
  notes: row.notes,
  createdBy: row.created_by,
  approvedBy: row.approved_by,
  approvedAt: row.approved_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  items: items.map((it) => ({
    id: it.id,
    productId: it.product_id,
    variantId: it.variant_id,
    productName: it.product_name,
    variantName: it.variant_name,
    sku: it.sku,
    orderedQty: it.ordered_qty,
    receivedQty: it.received_qty,
    unitCost: Number(it.unit_cost),
    lineTotal: Number(it.line_total),
  })),
});

export const listPurchaseOrders = async ({ status, supplierId } = {}) => {
  const conditions = [];
  const params = [];

  if (status && status !== 'all') {
    params.push(status);
    conditions.push(`po.status = $${params.length}`);
  }
  if (supplierId) {
    params.push(Number.parseInt(supplierId, 10));
    conditions.push(`po.supplier_id = $${params.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query(
    `SELECT po.*, s.name AS supplier_name, w.name AS warehouse_name
     FROM purchase_orders po
     JOIN suppliers s ON s.id = po.supplier_id
     JOIN warehouses w ON w.id = po.warehouse_id
     ${whereSql}
     ORDER BY po.created_at DESC`,
    params
  );

  return res.rows.map((r) => formatPo(r));
};

export const getPurchaseOrderById = async (id) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid purchase order ID', 400);
  }

  const res = await query(
    `SELECT po.*, s.name AS supplier_name, w.name AS warehouse_name
     FROM purchase_orders po
     JOIN suppliers s ON s.id = po.supplier_id
     JOIN warehouses w ON w.id = po.warehouse_id
     WHERE po.id = $1
     LIMIT 1`,
    [numericId]
  );

  if (res.rowCount === 0) {
    throw new AppError('Purchase order not found', 404);
  }

  const itemsRes = await query(
    'SELECT * FROM purchase_order_items WHERE purchase_order_id = $1 ORDER BY id ASC',
    [numericId]
  );

  return formatPo(res.rows[0], itemsRes.rows);
};

export const createPurchaseOrder = async (payload, userId) => {
  const poNumber = generatePoNumber();

  const createdId = await withTransaction(async (client) => {
    const supCheck = await client.query('SELECT id, status FROM suppliers WHERE id = $1 LIMIT 1', [
      payload.supplierId,
    ]);
    if (supCheck.rowCount === 0) {
      throw new AppError('Supplier not found', 404);
    }
    if (supCheck.rows[0].status !== 'active') {
      throw new AppError('Cannot create purchase order for an inactive supplier', 400);
    }

    const whCheck = await client.query('SELECT id, is_active FROM warehouses WHERE id = $1 LIMIT 1', [
      payload.warehouseId,
    ]);
    if (whCheck.rowCount === 0 || !whCheck.rows[0].is_active) {
      throw new AppError('Active destination warehouse is required', 400);
    }

    let totalCost = 0;
    const preparedItems = [];

    for (const item of payload.items) {
      const varRes = await client.query(
        `SELECT pv.id, pv.sku, pv.variant_name, p.id AS product_id, p.name AS product_name
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         WHERE pv.id = $1
         LIMIT 1`,
        [item.variantId]
      );
      if (varRes.rowCount === 0) {
        throw new AppError(`Variant ${item.variantId} not found`, 404);
      }
      const v = varRes.rows[0];
      const lineTotal = Number((item.unitCost * item.orderedQty).toFixed(2));
      totalCost += lineTotal;

      preparedItems.push({
        productId: v.product_id,
        variantId: v.id,
        productName: v.product_name,
        variantName: v.variant_name,
        sku: v.sku,
        orderedQty: item.orderedQty,
        unitCost: item.unitCost,
        lineTotal,
      });
    }

    const poRes = await client.query(
      `INSERT INTO purchase_orders (
         po_number, supplier_id, warehouse_id, status, expected_delivery_date,
         total_cost, notes, created_by
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        poNumber,
        payload.supplierId,
        payload.warehouseId,
        payload.status || 'draft',
        payload.expectedDeliveryDate || null,
        Number(totalCost.toFixed(2)),
        payload.notes || null,
        userId,
      ]
    );
    const poId = poRes.rows[0].id;

    for (const pi of preparedItems) {
      await client.query(
        `INSERT INTO purchase_order_items (
           purchase_order_id, product_id, variant_id, product_name, variant_name,
           sku, ordered_qty, received_qty, unit_cost, line_total
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8, $9)`,
        [
          poId,
          pi.productId,
          pi.variantId,
          pi.productName,
          pi.variantName,
          pi.sku,
          pi.orderedQty,
          pi.unitCost,
          pi.lineTotal,
        ]
      );
    }

    return poId;
  });

  return getPurchaseOrderById(createdId);
};

export const updatePurchaseOrderStatus = async (id, nextStatus, userId) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid purchase order ID', 400);
  }

  const res = await query('SELECT status FROM purchase_orders WHERE id = $1 LIMIT 1', [numericId]);
  if (res.rowCount === 0) {
    throw new AppError('Purchase order not found', 404);
  }

  const current = res.rows[0].status;
  const allowedTransitions = {
    draft: ['submitted', 'cancelled'],
    submitted: ['approved', 'cancelled'],
    approved: ['cancelled'],
    partially_received: [],
    received: [],
    cancelled: [],
  };

  if (!allowedTransitions[current]?.includes(nextStatus)) {
    throw new AppError(`Cannot transition PO from "${current}" to "${nextStatus}"`, 400);
  }

  if (nextStatus === 'approved') {
    await query(
      `UPDATE purchase_orders
       SET status = $1, approved_by = $2, approved_at = NOW(), updated_at = NOW()
       WHERE id = $3`,
      [nextStatus, userId, numericId]
    );
  } else {
    await query(
      `UPDATE purchase_orders
       SET status = $1, updated_at = NOW()
       WHERE id = $2`,
      [nextStatus, numericId]
    );
  }

  return getPurchaseOrderById(numericId);
};

export const receivePurchaseOrderGoods = async (id, payload, userId) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid purchase order ID', 400);
  }

  await withTransaction(async (client) => {
    const poRes = await client.query('SELECT * FROM purchase_orders WHERE id = $1 FOR UPDATE', [
      numericId,
    ]);
    if (poRes.rowCount === 0) {
      throw new AppError('Purchase order not found', 404);
    }
    const po = poRes.rows[0];

    if (!['approved', 'partially_received'].includes(po.status)) {
      throw new AppError(
        `Goods can only be received for approved or partially_received POs (current: ${po.status})`,
        400
      );
    }

    for (const entry of payload.items) {
      const itemRes = await client.query(
        'SELECT * FROM purchase_order_items WHERE id = $1 AND purchase_order_id = $2 FOR UPDATE',
        [entry.itemId, numericId]
      );
      if (itemRes.rowCount === 0) {
        throw new AppError(`PO item ${entry.itemId} not found`, 404);
      }
      const item = itemRes.rows[0];
      const remainingToReceive = item.ordered_qty - item.received_qty;
      if (entry.receiveQty > remainingToReceive) {
        throw new AppError(
          `Cannot receive ${entry.receiveQty} for ${item.sku}; only ${remainingToReceive} remaining`,
          409
        );
      }

      const nextReceivedQty = item.received_qty + entry.receiveQty;
      await client.query('UPDATE purchase_order_items SET received_qty = $1 WHERE id = $2', [
        nextReceivedQty,
        item.id,
      ]);

      await applyStockMovementInTx(client, {
        variantId: item.variant_id,
        warehouseId: po.warehouse_id,
        movementType: 'purchase',
        quantity: entry.receiveQty,
        reason: payload.notes || `PO Goods Receipt (${po.po_number})`,
        referenceType: 'purchase_order',
        referenceId: `${po.po_number}-ITEM-${item.id}-${nextReceivedQty}`,
        userId,
      });
    }

    const summaryRes = await client.query(
      `SELECT COUNT(*) FILTER (WHERE received_qty < ordered_qty)::int AS pending_items
       FROM purchase_order_items
       WHERE purchase_order_id = $1`,
      [numericId]
    );

    const nextStatus =
      summaryRes.rows[0].pending_items === 0 ? 'received' : 'partially_received';

    await client.query(
      'UPDATE purchase_orders SET status = $1, updated_at = NOW() WHERE id = $2',
      [nextStatus, numericId]
    );
  });

  return getPurchaseOrderById(numericId);
};
