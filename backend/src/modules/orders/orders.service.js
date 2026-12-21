import crypto from 'node:crypto';
import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';
import { getOrCreateCart } from '../cart/cart.service.js';
import { applyStockMovementInTx } from '../inventory/inventory.service.js';
import { getPricingForVariant } from '../pricing/pricing.service.js';

const FREE_DELIVERY_THRESHOLD_NPR = 75000;
const STANDARD_DELIVERY_CHARGE_NPR = 1500;

const generateOrderNumber = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SI-${y}${m}${d}-${rand}`;
};

const formatOrder = (row, items = []) => ({
  id: row.id,
  orderNumber: row.order_number,
  userId: row.user_id,
  orderType: row.order_type,
  orderStatus: row.order_status,
  paymentMethod: row.payment_method,
  paymentStatus: row.payment_status,
  deliveryMethod: row.delivery_method,
  shippingAddress: {
    recipientName: row.shipping_recipient_name,
    phone: row.shipping_phone,
    province: row.shipping_province,
    city: row.shipping_city,
    streetAddress: row.shipping_street_address,
    postalCode: row.shipping_postal_code,
  },
  deliveryNotes: row.delivery_notes,
  subtotalAmount: Number(row.subtotal_amount),
  deliveryCharge: Number(row.delivery_charge),
  discountAmount: Number(row.discount_amount),
  totalAmount: Number(row.total_amount),
  currency: row.currency,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  items: items.map((item) => ({
    id: item.id,
    productId: item.product_id,
    variantId: item.variant_id,
    warehouseId: item.warehouse_id,
    productName: item.product_name,
    variantName: item.variant_name,
    sku: item.sku,
    quantity: item.quantity,
    unitPrice: Number(item.unit_price),
    lineTotal: Number(item.line_total),
  })),
});

export const getOrderDetails = async (user, idOrOrderNumber) => {
  const isNumeric = /^\d+$/.test(String(idOrOrderNumber));
  const orderRes = await query(
    `SELECT * FROM orders WHERE ${isNumeric ? 'id = $1' : 'order_number = $1'} LIMIT 1`,
    [isNumeric ? Number.parseInt(idOrOrderNumber, 10) : idOrOrderNumber]
  );

  if (orderRes.rowCount === 0) {
    throw new AppError('Order not found', 404);
  }

  const order = orderRes.rows[0];
  const isAdminOrStaff = user.role === 'admin' || user.role === 'staff';
  if (!isAdminOrStaff && order.user_id !== user.id) {
    throw new AppError('Forbidden: you cannot access this order', 403);
  }

  const [itemsRes, deliveryRes, paymentsRes, refundsRes, installationsRes, warrantiesRes, returnsRes] =
    await Promise.all([
      query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC', [order.id]),
      query('SELECT * FROM deliveries WHERE order_id = $1 LIMIT 1', [order.id]),
      query('SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC', [order.id]),
      query('SELECT * FROM refunds WHERE order_id = $1 ORDER BY created_at DESC', [order.id]),
      query('SELECT * FROM installation_appointments WHERE order_id = $1 ORDER BY scheduled_date DESC', [order.id]),
      query('SELECT * FROM warranties WHERE order_id = $1 ORDER BY id ASC', [order.id]),
      query('SELECT * FROM return_requests WHERE order_id = $1 ORDER BY created_at DESC', [order.id]),
    ]);

  return {
    ...formatOrder(order, itemsRes.rows),
    delivery: deliveryRes.rows[0] || null,
    payments: paymentsRes.rows,
    refunds: refundsRes.rows,
    installations: installationsRes.rows,
    warranties: warrantiesRes.rows,
    returns: returnsRes.rows,
  };
};

export const listUserOrders = async (userId, { page = 1, limit = 15 } = {}) => {
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 15));
  const offset = (pageNum - 1) * limitNum;

  const countRes = await query('SELECT COUNT(*)::int AS total FROM orders WHERE user_id = $1', [
    userId,
  ]);
  const ordersRes = await query(
    `SELECT o.*,
            COALESCE(SUM(oi.quantity), 0)::int AS item_count,
            (
              SELECT COALESCE(
                (SELECT pi.url FROM product_images pi WHERE pi.product_id = oi_first.product_id ORDER BY pi.is_primary DESC, pi.display_order ASC, pi.id ASC LIMIT 1),
                NULL
              )
              FROM order_items oi_first
              WHERE oi_first.order_id = o.id
              ORDER BY oi_first.id ASC
              LIMIT 1
            ) AS primary_image,
            (
              SELECT oi_first.product_name
              FROM order_items oi_first
              WHERE oi_first.order_id = o.id
              ORDER BY oi_first.id ASC
              LIMIT 1
            ) AS preview_product_name
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1
     GROUP BY o.id
     ORDER BY o.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limitNum, offset]
  );

  return {
    orders: ordersRes.rows.map((row) => ({
      ...formatOrder(row),
      itemCount: row.item_count,
      primaryImage: row.primary_image || null,
      previewProductName: row.preview_product_name || null,
    })),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: countRes.rows[0].total,
      totalPages: Math.max(1, Math.ceil(countRes.rows[0].total / limitNum)),
    },
  };
};

export const createOrder = async (user, payload, headerIdempotencyKey = null) => {
  const idempotencyKey = headerIdempotencyKey || payload.idempotencyKey || null;

  if (idempotencyKey) {
    const existingOrderRes = await query(
      'SELECT id, user_id FROM orders WHERE idempotency_key = $1 LIMIT 1',
      [idempotencyKey]
    );
    if (existingOrderRes.rowCount > 0) {
      if (existingOrderRes.rows[0].user_id !== user.id) {
        throw new AppError('Idempotency key conflict', 409);
      }
      const existingOrder = await getOrderDetails(user, existingOrderRes.rows[0].id);
      return { order: existingOrder, idempotentReplay: true };
    }
  }

  const createdOrderId = await withTransaction(async (client) => {
    // 1. Resolve shipping address
    let shipping = null;
    if (payload.addressId) {
      const addrRes = await client.query(
        'SELECT * FROM addresses WHERE id = $1 AND user_id = $2 LIMIT 1',
        [payload.addressId, user.id]
      );
      if (addrRes.rowCount === 0) {
        throw new AppError('Selected delivery address not found', 404);
      }
      const a = addrRes.rows[0];
      shipping = {
        recipientName: a.recipient_name,
        phone: a.phone,
        province: a.province,
        city: a.city,
        streetAddress: a.street_address,
        postalCode: a.postal_code,
      };
    } else {
      shipping = payload.shippingAddress;
    }

    // 2. Load & lock cart items
    const cart = await getOrCreateCart(user.id, client);
    const cartItemsRes = await client.query(
      `SELECT ci.id, ci.variant_id, ci.quantity,
              pv.sku, pv.variant_name, pv.is_active AS variant_active,
              p.id AS product_id, p.name AS product_name, p.product_type, p.is_active AS product_active
       FROM cart_items ci
       JOIN product_variants pv ON pv.id = ci.variant_id
       JOIN products p ON p.id = pv.product_id
       WHERE ci.cart_id = $1
       ORDER BY ci.id ASC
       FOR UPDATE OF ci`,
      [cart.id]
    );

    if (cartItemsRes.rowCount === 0) {
      throw new AppError('Your shopping cart is empty', 400);
    }

    const orderNumber = generateOrderNumber();
    const orderType = user.role === 'business' ? 'b2b' : 'b2c';

    let subtotalAmount = 0;
    let totalRetailAmount = 0;
    const preparedItems = [];

    // 3. Recalculate authoritative pricing & reserve inventory
    for (const item of cartItemsRes.rows) {
      if (!item.variant_active || !item.product_active) {
        throw new AppError(`"${item.product_name}" is no longer available`, 400);
      }

      const pricing = await getPricingForVariant(item.variant_id, {
        user,
        qty: item.quantity,
      });

      const unitPrice = pricing.effectivePrice;
      const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
      subtotalAmount += lineTotal;
      totalRetailAmount += Number((pricing.retailPrice * item.quantity).toFixed(2));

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

        let remaining = item.quantity;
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
              reason: `Order reservation (${orderNumber})`,
              referenceType: 'order_reservation',
              referenceId: `${orderNumber}-V${item.variant_id}`,
              userId: user.id,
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

      preparedItems.push({
        productId: item.product_id,
        variantId: item.variant_id,
        warehouseId: primaryWarehouseId,
        productName: item.product_name,
        variantName: item.variant_name,
        sku: item.sku,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      });
    }

    subtotalAmount = Number(subtotalAmount.toFixed(2));
    const discountAmount = Number(Math.max(0, totalRetailAmount - subtotalAmount).toFixed(2));
    const deliveryCharge =
      payload.deliveryMethod === 'showroom_pickup' ||
      subtotalAmount >= FREE_DELIVERY_THRESHOLD_NPR
        ? 0
        : STANDARD_DELIVERY_CHARGE_NPR;
    const totalAmount = Number((subtotalAmount + deliveryCharge).toFixed(2));

    // 4. Insert order (payment_status stays 'pending' — no fake payment processing)
    let creditBusiness = null;
    if (payload.paymentMethod === 'credit') {
      const bpRes = await client.query(
        `SELECT id, approval_status, credit_enabled, credit_limit, outstanding_balance
         FROM business_profiles
         WHERE user_id = $1
         FOR UPDATE`,
        [user.id]
      );
      if (bpRes.rowCount === 0 || bpRes.rows[0].approval_status !== 'approved') {
        throw new AppError('Only approved businesses can order on credit', 403);
      }
      creditBusiness = bpRes.rows[0];
      if (!creditBusiness.credit_enabled) {
        throw new AppError('Credit purchasing is not enabled for your business account', 403);
      }
      const currentBalance = Number(creditBusiness.outstanding_balance);
      const limit = Number(creditBusiness.credit_limit);
      if (currentBalance + totalAmount > limit) {
        throw new AppError(
          `Credit limit exceeded (available credit: NPR ${(limit - currentBalance).toFixed(2)}, order total: NPR ${totalAmount.toFixed(2)})`,
          409
        );
      }
    }

    const orderRes = await client.query(
      `INSERT INTO orders (
         order_number, user_id, idempotency_key, order_type, order_status,
         payment_method, payment_status, delivery_method,
         shipping_recipient_name, shipping_phone, shipping_province,
         shipping_city, shipping_street_address, shipping_postal_code,
         delivery_notes, subtotal_amount, delivery_charge, discount_amount, total_amount, currency
       )
       VALUES ($1, $2, $3, $4, 'pending', $5, 'pending', $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, 'NPR')
       RETURNING id`,
      [
        orderNumber,
        user.id,
        idempotencyKey,
        orderType,
        payload.paymentMethod,
        payload.deliveryMethod,
        shipping.recipientName,
        shipping.phone,
        shipping.province ?? null,
        shipping.city,
        shipping.streetAddress,
        shipping.postalCode ?? null,
        payload.deliveryNotes ?? null,
        subtotalAmount,
        deliveryCharge,
        discountAmount,
        totalAmount,
      ]
    );
    const orderId = orderRes.rows[0].id;

    // Create initial pending payment record for COD, Bank Transfer, and Online Gateways (eSewa/Khalti)
    if (payload.paymentMethod !== 'credit' && totalAmount > 0) {
      const dbPaymentMethod = payload.paymentMethod === 'cod' ? 'cash' : payload.paymentMethod;
      const provider =
        payload.paymentMethod === 'cod'
          ? 'cod'
          : payload.paymentMethod === 'bank_transfer'
            ? 'bank_transfer'
            : payload.paymentProvider || 'digital_payment';

      await client.query(
        `INSERT INTO payments (order_id, payment_method, provider, amount, status, notes)
         VALUES ($1, $2, $3, $4, 'pending', $5)`,
        [
          orderId,
          dbPaymentMethod,
          provider,
          totalAmount,
          `Initial ${provider.toUpperCase()} payment awaiting verification`,
        ]
      );
    }

    if (creditBusiness) {
      const prevBal = Number(creditBusiness.outstanding_balance);
      const newBal = Number((prevBal + totalAmount).toFixed(2));
      await client.query(
        'UPDATE business_profiles SET outstanding_balance = $1, updated_at = NOW() WHERE id = $2',
        [newBal, creditBusiness.id]
      );
      await client.query(
        `INSERT INTO credit_transactions (
           business_profile_id, order_id, transaction_type, amount,
           previous_balance, new_balance, reference, notes, created_by
         )
         VALUES ($1, $2, 'charge', $3, $4, $5, $6, 'B2B credit order charge', $7)`,
        [creditBusiness.id, orderId, totalAmount, prevBal, newBal, orderNumber, user.id]
      );
    }

    // 5. Insert order items preserving snapshots
    for (const pi of preparedItems) {
      await client.query(
        `INSERT INTO order_items (
           order_id, product_id, variant_id, warehouse_id,
           product_name, variant_name, sku, quantity, unit_price, line_total
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          orderId,
          pi.productId,
          pi.variantId,
          pi.warehouseId,
          pi.productName,
          pi.variantName,
          pi.sku,
          pi.quantity,
          pi.unitPrice,
          pi.lineTotal,
        ]
      );
    }

    // 6. Clear cart items
    await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cart.id]);

    return orderId;
  });

  const order = await getOrderDetails(user, createdOrderId);
  return { order, idempotentReplay: false };
};
