import crypto from 'node:crypto';
import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';
import { applyStockMovementInTx, getVariantInventorySummary } from '../inventory/inventory.service.js';
import { getOrderDetails, listUserOrders } from '../orders/orders.service.js';
import { getPricingForVariant } from '../pricing/pricing.service.js';

const generateQuotationNumber = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `QT-${y}${m}${d}-${rand}`;
};

const generateOrderNumber = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SI-${y}${m}${d}-${rand}`;
};

const getApprovedBusinessForUser = async (userId) => {
  const res = await query(
    "SELECT * FROM business_profiles WHERE user_id = $1 AND approval_status = 'approved' LIMIT 1",
    [userId]
  );
  if (res.rowCount === 0) {
    throw new AppError('Approved business account required', 403);
  }
  return res.rows[0];
};

const formatQuotation = (row, items = []) => ({
  id: row.id,
  quotationNumber: row.quotation_number,
  businessProfileId: row.business_profile_id,
  businessName: row.business_name || null,
  userId: row.user_id,
  status: row.status,
  requirements: row.requirements,
  adminNotes: row.admin_notes,
  subtotalAmount: Number(row.subtotal_amount),
  discountAmount: Number(row.discount_amount),
  totalAmount: Number(row.total_amount),
  validUntil: row.valid_until,
  convertedOrderId: row.converted_order_id,
  reviewedBy: row.reviewed_by,
  reviewedAt: row.reviewed_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  items: items.map((it) => ({
    id: it.id,
    productId: it.product_id,
    variantId: it.variant_id,
    productName: it.product_name,
    variantName: it.variant_name,
    sku: it.sku,
    requestedQty: it.requested_qty,
    catalogUnitPrice:
      it.catalog_unit_price !== undefined && it.catalog_unit_price !== null
        ? Number(it.catalog_unit_price)
        : null,
    quotedUnitPrice: it.quoted_unit_price !== null ? Number(it.quoted_unit_price) : null,
    lineTotal: Number(it.line_total),
    notes: it.notes,
  })),
});

export const getB2BDashboard = async (user) => {
  const bp = await getApprovedBusinessForUser(user.id);

  const [orderStatsRes, quoteStatsRes, creditTxRes] = await Promise.all([
    query(
      `SELECT COUNT(*)::int AS total_orders,
              COALESCE(SUM(total_amount), 0)::numeric AS total_spend
       FROM orders
       WHERE user_id = $1`,
      [user.id]
    ),
    query(
      `SELECT COUNT(*) FILTER (WHERE status IN ('requested', 'under_review'))::int AS pending_count,
              COUNT(*) FILTER (WHERE status = 'sent')::int AS sent_count,
              COUNT(*)::int AS total_count
       FROM quotations
       WHERE business_profile_id = $1`,
      [bp.id]
    ),
    query(
      `SELECT * FROM credit_transactions
       WHERE business_profile_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT 20`,
      [bp.id]
    ),
  ]);

  const creditLimit = Number(bp.credit_limit);
  const outstandingBalance = Number(bp.outstanding_balance);
  const availableCredit = Math.max(0, Number((creditLimit - outstandingBalance).toFixed(2)));
  const utilizationPct =
    creditLimit > 0 ? Math.min(100, Math.round((outstandingBalance / creditLimit) * 100)) : 0;

  return {
    businessProfile: {
      id: bp.id,
      businessName: bp.business_name,
      registrationNumber: bp.registration_number,
      panNumber: bp.pan_number,
      businessAddress: bp.business_address,
      contactName: bp.contact_name,
      phone: bp.phone,
      email: bp.email,
      approvalStatus: bp.approval_status,
      creditEnabled: bp.credit_enabled,
      creditLimit,
      outstandingBalance,
      availableCredit,
      creditUtilizationPct: utilizationPct,
    },
    stats: {
      totalOrders: orderStatsRes.rows[0].total_orders,
      totalSpend: Number(orderStatsRes.rows[0].total_spend),
      pendingQuotations: quoteStatsRes.rows[0].pending_count,
      sentQuotations: quoteStatsRes.rows[0].sent_count,
      totalQuotations: quoteStatsRes.rows[0].total_count,
    },
    creditTransactions: creditTxRes.rows.map((tx) => ({
      id: tx.id,
      transactionType: tx.transaction_type,
      amount: Number(tx.amount),
      previousBalance: Number(tx.previous_balance),
      newBalance: Number(tx.new_balance),
      reference: tx.reference,
      notes: tx.notes,
      createdAt: tx.created_at,
    })),
  };
};

export const getWholesaleCatalog = async (user, { search, categoryId } = {}) => {
  await getApprovedBusinessForUser(user.id);

  const conditions = ['p.is_active = TRUE', 'pv.is_active = TRUE'];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(p.name ILIKE $${params.length} OR pv.sku ILIKE $${params.length} OR pv.variant_name ILIKE $${params.length})`
    );
  }
  if (categoryId) {
    params.push(Number.parseInt(categoryId, 10));
    conditions.push(`p.category_id = $${params.length}`);
  }

  const rowsRes = await query(
    `SELECT pv.id AS variant_id, pv.sku, pv.variant_name, pv.size, pv.color, pv.material,
            pv.retail_price,
            p.id AS product_id, p.name AS product_name, p.slug AS product_slug, p.product_type,
            c.name AS category_name,
            (
              SELECT pi.url FROM product_images pi
              WHERE pi.product_id = p.id
              ORDER BY pi.is_primary DESC, pi.display_order ASC, pi.id ASC
              LIMIT 1
            ) AS primary_image
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     JOIN categories c ON c.id = p.category_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY p.name ASC, pv.id ASC`,
    params
  );

  const items = [];
  for (const row of rowsRes.rows) {
    const [pricing, inv] = await Promise.all([
      getPricingForVariant(row.variant_id, { user, qty: 1 }),
      getVariantInventorySummary(row.variant_id, false),
    ]);

    items.push({
      variantId: row.variant_id,
      productId: row.product_id,
      productName: row.product_name,
      productSlug: row.product_slug,
      productType: row.product_type,
      categoryName: row.category_name,
      sku: row.sku,
      variantName: row.variant_name,
      size: row.size,
      color: row.color,
      material: row.material,
      primaryImage: row.primary_image || null,
      retailPrice: pricing.retailPrice,
      effectivePrice: pricing.effectivePrice,
      minimumOrderQty: pricing.minimumOrderQty,
      wholesaleTiers: pricing.wholesaleTiers,
      businessSpecificRules: pricing.businessSpecificRules,
      availableQty: inv.availableQty,
      inStock: row.product_type === 'made_to_order' ? true : inv.inStock,
    });
  }

  return items;
};

export const getB2BOrders = async (user, queryParams) => {
  await getApprovedBusinessForUser(user.id);
  return listUserOrders(user.id, queryParams);
};

export const requestQuotation = async (user, payload) => {
  const bp = await getApprovedBusinessForUser(user.id);
  const quotationNumber = generateQuotationNumber();

  const createdId = await withTransaction(async (client) => {
    const qtRes = await client.query(
      `INSERT INTO quotations (
         quotation_number, business_profile_id, user_id, status, requirements
       )
       VALUES ($1, $2, $3, 'requested', $4)
       RETURNING id`,
      [quotationNumber, bp.id, user.id, payload.requirements ?? null]
    );
    const quotationId = qtRes.rows[0].id;

    for (const item of payload.items) {
      const varRes = await client.query(
        `SELECT pv.id, pv.sku, pv.variant_name, pv.retail_price,
                p.id AS product_id, p.name AS product_name
         FROM product_variants pv
         JOIN products p ON p.id = pv.product_id
         WHERE pv.id = $1 AND pv.is_active = TRUE AND p.is_active = TRUE
         LIMIT 1`,
        [item.variantId]
      );
      if (varRes.rowCount === 0) {
        throw new AppError(`Variant ID ${item.variantId} not found or inactive`, 404);
      }
      const v = varRes.rows[0];

      await client.query(
        `INSERT INTO quotation_items (
           quotation_id, product_id, variant_id, product_name, variant_name,
           sku, requested_qty, quoted_unit_price, line_total, notes
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, 0, $8)`,
        [
          quotationId,
          v.product_id,
          v.id,
          v.product_name,
          v.variant_name,
          v.sku,
          item.requestedQty,
          item.notes ?? null,
        ]
      );
    }

    return quotationId;
  });

  return getQuotationById(user, createdId);
};

export const listBusinessQuotations = async (user) => {
  const bp = await getApprovedBusinessForUser(user.id);
  const res = await query(
    `SELECT q.*, bp.business_name
     FROM quotations q
     JOIN business_profiles bp ON bp.id = q.business_profile_id
     WHERE q.business_profile_id = $1
     ORDER BY q.created_at DESC`,
    [bp.id]
  );
  return res.rows.map((r) => formatQuotation(r));
};

export const getQuotationById = async (user, idOrNumber) => {
  const isNumeric = /^\d+$/.test(String(idOrNumber));
  const res = await query(
    `SELECT q.*, bp.business_name
     FROM quotations q
     JOIN business_profiles bp ON bp.id = q.business_profile_id
     WHERE ${isNumeric ? 'q.id = $1' : 'q.quotation_number = $1'}
     LIMIT 1`,
    [isNumeric ? Number.parseInt(idOrNumber, 10) : idOrNumber]
  );

  if (res.rowCount === 0) {
    throw new AppError('Quotation not found', 404);
  }

  const row = res.rows[0];
  const isAdminOrStaff = user.role === 'admin' || user.role === 'staff';
  if (!isAdminOrStaff && row.user_id !== user.id) {
    throw new AppError('Forbidden: cannot access this quotation', 403);
  }

  const itemsRes = await query(
    `SELECT qi.*, pv.retail_price AS catalog_unit_price
     FROM quotation_items qi
     LEFT JOIN product_variants pv ON pv.id = qi.variant_id
     WHERE qi.quotation_id = $1
     ORDER BY qi.id ASC`,
    [row.id]
  );

  return formatQuotation(row, itemsRes.rows);
};

export const respondToQuotation = async (user, quotationId, { action }) => {
  const bp = await getApprovedBusinessForUser(user.id);
  const numericId = Number.parseInt(quotationId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid quotation ID', 400);
  }

  const res = await query(
    'SELECT * FROM quotations WHERE id = $1 AND business_profile_id = $2 LIMIT 1',
    [numericId, bp.id]
  );
  if (res.rowCount === 0) {
    throw new AppError('Quotation not found', 404);
  }

  const qt = res.rows[0];
  if (qt.status !== 'sent') {
    throw new AppError(`Cannot ${action} quotation in status "${qt.status}"`, 400);
  }

  if (qt.valid_until && new Date(qt.valid_until) < new Date()) {
    await query("UPDATE quotations SET status = 'expired', updated_at = NOW() WHERE id = $1", [
      qt.id,
    ]);
    throw new AppError('This quotation has expired', 400);
  }

  const nextStatus = action === 'accept' ? 'accepted' : 'rejected';
  await query('UPDATE quotations SET status = $1, updated_at = NOW() WHERE id = $2', [
    nextStatus,
    qt.id,
  ]);

  return getQuotationById(user, qt.id);
};

export const adminListQuotations = async (statusFilter) => {
  const params = [];
  let whereSql = '';
  if (statusFilter && statusFilter !== 'all') {
    params.push(statusFilter);
    whereSql = 'WHERE q.status = $1';
  }

  const res = await query(
    `SELECT q.*, bp.business_name
     FROM quotations q
     JOIN business_profiles bp ON bp.id = q.business_profile_id
     ${whereSql}
     ORDER BY q.created_at DESC`,
    params
  );

  return res.rows.map((r) => formatQuotation(r));
};

export const adminReviewQuotation = async (quotationId, adminUser, payload) => {
  const numericId = Number.parseInt(quotationId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid quotation ID', 400);
  }

  await withTransaction(async (client) => {
    const qtRes = await client.query('SELECT * FROM quotations WHERE id = $1 FOR UPDATE', [
      numericId,
    ]);
    if (qtRes.rowCount === 0) {
      throw new AppError('Quotation not found', 404);
    }
    const qt = qtRes.rows[0];
    if (qt.status === 'converted') {
      throw new AppError('Cannot modify a quotation that has already been converted', 400);
    }

    if (Array.isArray(payload.items)) {
      for (const itemUpd of payload.items) {
        const itemRes = await client.query(
          'SELECT id, requested_qty FROM quotation_items WHERE id = $1 AND quotation_id = $2 LIMIT 1',
          [itemUpd.id, numericId]
        );
        if (itemRes.rowCount === 0) {
          throw new AppError(`Quotation item ${itemUpd.id} not found`, 404);
        }
        const lineTotal = Number(
          (itemUpd.quotedUnitPrice * itemRes.rows[0].requested_qty).toFixed(2)
        );
        await client.query(
          'UPDATE quotation_items SET quoted_unit_price = $1, line_total = $2 WHERE id = $3',
          [itemUpd.quotedUnitPrice, lineTotal, itemUpd.id]
        );
      }
    }

    const itemsSumRes = await client.query(
      `SELECT COALESCE(SUM(line_total), 0)::numeric AS subtotal,
              COUNT(*) FILTER (WHERE quoted_unit_price IS NULL)::int AS unquoted_count
       FROM quotation_items
       WHERE quotation_id = $1`,
      [numericId]
    );

    const subtotal = Number(itemsSumRes.rows[0].subtotal);
    const unquotedCount = itemsSumRes.rows[0].unquoted_count;

    if (payload.status === 'sent' && unquotedCount > 0) {
      throw new AppError('All quotation items must have a quoted unit price before sending', 400);
    }

    const discount = Number(payload.discountAmount || 0);
    if (discount > subtotal) {
      throw new AppError('Discount cannot exceed quotation subtotal', 400);
    }
    const total = Number((subtotal - discount).toFixed(2));

    await client.query(
      `UPDATE quotations
       SET status = $1,
           admin_notes = COALESCE($2, admin_notes),
           subtotal_amount = $3,
           discount_amount = $4,
           total_amount = $5,
           valid_until = $6,
           reviewed_by = $7,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE id = $8`,
      [
        payload.status,
        payload.adminNotes ?? null,
        subtotal,
        discount,
        total,
        payload.validUntil || null,
        adminUser.id,
        numericId,
      ]
    );
  });

  return getQuotationById(adminUser, numericId);
};

export const adminConvertQuotationToOrder = async (quotationId, adminUser, payload) => {
  const numericId = Number.parseInt(quotationId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid quotation ID', 400);
  }

  const createdOrderId = await withTransaction(async (client) => {
    const qtRes = await client.query('SELECT * FROM quotations WHERE id = $1 FOR UPDATE', [
      numericId,
    ]);
    if (qtRes.rowCount === 0) {
      throw new AppError('Quotation not found', 404);
    }
    const qt = qtRes.rows[0];
    if (qt.status !== 'accepted') {
      throw new AppError('Only accepted quotations can be converted into orders', 400);
    }

    const bpRes = await client.query(
      'SELECT * FROM business_profiles WHERE id = $1 FOR UPDATE',
      [qt.business_profile_id]
    );
    const bp = bpRes.rows[0];

    const itemsRes = await client.query(
      `SELECT qi.*, p.product_type
       FROM quotation_items qi
       JOIN products p ON p.id = qi.product_id
       WHERE qi.quotation_id = $1
       ORDER BY qi.id ASC`,
      [numericId]
    );

    const orderNumber = generateOrderNumber();
    const totalAmount = Number(qt.total_amount);

    if (payload.paymentMethod === 'credit') {
      if (!bp.credit_enabled) {
        throw new AppError('Credit purchasing is not enabled for this business', 403);
      }
      const prevBal = Number(bp.outstanding_balance);
      const limit = Number(bp.credit_limit);
      if (prevBal + totalAmount > limit) {
        throw new AppError(
          `Credit limit exceeded (available: NPR ${(limit - prevBal).toFixed(2)}, order: NPR ${totalAmount.toFixed(2)})`,
          409
        );
      }
    }

    const orderRes = await client.query(
      `INSERT INTO orders (
         order_number, user_id, order_type, order_status,
         payment_method, payment_status, delivery_method,
         shipping_recipient_name, shipping_phone, shipping_city,
         shipping_street_address, delivery_notes,
         subtotal_amount, delivery_charge, discount_amount, total_amount, currency
       )
       VALUES ($1, $2, 'b2b', 'confirmed', $3, 'pending', $4, $5, $6, $7, $8, $9, $10, 0, $11, $12, 'NPR')
       RETURNING id`,
      [
        orderNumber,
        qt.user_id,
        payload.paymentMethod,
        payload.deliveryMethod,
        bp.contact_name,
        bp.phone,
        'Kathmandu',
        bp.business_address,
        payload.deliveryNotes || `Converted from ${qt.quotation_number}`,
        qt.subtotal_amount,
        qt.discount_amount,
        totalAmount,
      ]
    );
    const orderId = orderRes.rows[0].id;

    for (const item of itemsRes.rows) {
      let primaryWarehouseId = null;
      if (item.product_type === 'standard') {
        const invRowsRes = await client.query(
          `SELECT i.id, i.warehouse_id, i.available_qty
           FROM inventory i
           JOIN warehouses w ON w.id = i.warehouse_id
           WHERE i.variant_id = $1 AND w.is_active = TRUE AND i.available_qty > 0
           ORDER BY i.available_qty DESC
           FOR UPDATE OF i`,
          [item.variant_id]
        );
        let remaining = item.requested_qty;
        for (const invRow of invRowsRes.rows) {
          if (remaining <= 0) break;
          const allocate = Math.min(remaining, invRow.available_qty);
          if (allocate > 0) {
            if (!primaryWarehouseId) primaryWarehouseId = invRow.warehouse_id;
            await applyStockMovementInTx(client, {
              variantId: item.variant_id,
              warehouseId: invRow.warehouse_id,
              movementType: 'reservation',
              quantity: allocate,
              reason: `Quotation conversion (${qt.quotation_number} -> ${orderNumber})`,
              referenceType: 'order_reservation',
              referenceId: `${orderNumber}-V${item.variant_id}`,
              userId: adminUser.id,
            });
            remaining -= allocate;
          }
        }
        if (remaining > 0) {
          throw new AppError(
            `Insufficient stock for "${item.product_name} (${item.variant_name})"`,
            409
          );
        }
      }

      await client.query(
        `INSERT INTO order_items (
           order_id, product_id, variant_id, warehouse_id,
           product_name, variant_name, sku, quantity, unit_price, line_total
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          orderId,
          item.product_id,
          item.variant_id,
          primaryWarehouseId,
          item.product_name,
          item.variant_name,
          item.sku,
          item.requested_qty,
          item.quoted_unit_price,
          item.line_total,
        ]
      );
    }

    if (payload.paymentMethod === 'credit') {
      const prevBal = Number(bp.outstanding_balance);
      const newBal = Number((prevBal + totalAmount).toFixed(2));
      await client.query(
        'UPDATE business_profiles SET outstanding_balance = $1, updated_at = NOW() WHERE id = $2',
        [newBal, bp.id]
      );
      await client.query(
        `INSERT INTO credit_transactions (
           business_profile_id, order_id, transaction_type, amount,
           previous_balance, new_balance, reference, notes, created_by
         )
         VALUES ($1, $2, 'charge', $3, $4, $5, $6, 'Converted quotation credit charge', $7)`,
        [bp.id, orderId, totalAmount, prevBal, newBal, orderNumber, adminUser.id]
      );
    }

    await client.query(
      `UPDATE quotations
       SET status = 'converted', converted_order_id = $1, updated_at = NOW()
       WHERE id = $2`,
      [orderId, numericId]
    );

    return orderId;
  });

  return getOrderDetails(adminUser, createdOrderId);
};

export const adminUpdateBusinessCredit = async (businessId, adminUserId, payload) => {
  const numericId = Number.parseInt(businessId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid business ID', 400);
  }

  return withTransaction(async (client) => {
    const bpRes = await client.query(
      'SELECT * FROM business_profiles WHERE id = $1 FOR UPDATE',
      [numericId]
    );
    if (bpRes.rowCount === 0) {
      throw new AppError('Business profile not found', 404);
    }
    const bp = bpRes.rows[0];
    if (bp.approval_status !== 'approved') {
      throw new AppError('Credit can only be managed for approved businesses', 400);
    }

    const prevBal = Number(bp.outstanding_balance);

    if (payload.action === 'configure') {
      const nextEnabled =
        payload.creditEnabled !== undefined ? payload.creditEnabled : bp.credit_enabled;
      const nextLimit =
        payload.creditLimit !== undefined ? payload.creditLimit : Number(bp.credit_limit);

      await client.query(
        `UPDATE business_profiles
         SET credit_enabled = $1, credit_limit = $2, updated_at = NOW()
         WHERE id = $3`,
        [nextEnabled, nextLimit, numericId]
      );

      await client.query(
        `INSERT INTO credit_transactions (
           business_profile_id, transaction_type, amount, previous_balance, new_balance,
           reference, notes, created_by
         )
         VALUES ($1, 'limit_update', $2, $3, $4, $5, $6, $7)`,
        [
          numericId,
          nextLimit,
          prevBal,
          prevBal,
          payload.reference || 'LIMIT-CFG',
          payload.notes || `Credit ${nextEnabled ? 'enabled' : 'disabled'}, limit NPR ${nextLimit}`,
          adminUserId,
        ]
      );
    } else if (payload.action === 'payment') {
      const payAmount = Number(payload.amount || 0);
      if (payAmount <= 0) {
        throw new AppError('Payment amount must be greater than zero', 400);
      }
      const newBal = Math.max(0, Number((prevBal - payAmount).toFixed(2)));
      await client.query(
        'UPDATE business_profiles SET outstanding_balance = $1, updated_at = NOW() WHERE id = $2',
        [newBal, numericId]
      );
      await client.query(
        `INSERT INTO credit_transactions (
           business_profile_id, transaction_type, amount, previous_balance, new_balance,
           reference, notes, created_by
         )
         VALUES ($1, 'payment', $2, $3, $4, $5, $6, $7)`,
        [
          numericId,
          -payAmount,
          prevBal,
          newBal,
          payload.reference || 'PAYMENT',
          payload.notes || 'Credit payment received',
          adminUserId,
        ]
      );
    } else if (payload.action === 'adjustment') {
      const adjAmount = Number(payload.amount || 0);
      if (adjAmount === 0) {
        throw new AppError('Adjustment amount cannot be zero', 400);
      }
      const newBal = Math.max(0, Number((prevBal + adjAmount).toFixed(2)));
      await client.query(
        'UPDATE business_profiles SET outstanding_balance = $1, updated_at = NOW() WHERE id = $2',
        [newBal, numericId]
      );
      await client.query(
        `INSERT INTO credit_transactions (
           business_profile_id, transaction_type, amount, previous_balance, new_balance,
           reference, notes, created_by
         )
         VALUES ($1, 'adjustment', $2, $3, $4, $5, $6, $7)`,
        [
          numericId,
          adjAmount,
          prevBal,
          newBal,
          payload.reference || 'ADJUSTMENT',
          payload.notes || 'Manual credit balance adjustment',
          adminUserId,
        ]
      );
    }

    const updatedRes = await client.query('SELECT * FROM business_profiles WHERE id = $1', [
      numericId,
    ]);
    const u = updatedRes.rows[0];
    return {
      id: u.id,
      businessName: u.business_name,
      creditEnabled: u.credit_enabled,
      creditLimit: Number(u.credit_limit),
      outstandingBalance: Number(u.outstanding_balance),
    };
  });
};

export const adminGetBusinessCreditTransactions = async (businessId) => {
  const numericId = Number.parseInt(businessId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid business ID', 400);
  }
  const res = await query(
    `SELECT * FROM credit_transactions
     WHERE business_profile_id = $1
     ORDER BY created_at DESC, id DESC`,
    [numericId]
  );
  return res.rows.map((tx) => ({
    id: tx.id,
    transactionType: tx.transaction_type,
    amount: Number(tx.amount),
    previousBalance: Number(tx.previous_balance),
    newBalance: Number(tx.new_balance),
    reference: tx.reference,
    notes: tx.notes,
    createdAt: tx.created_at,
  }));
};
