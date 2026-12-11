import crypto from 'node:crypto';
import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

export const adminListOrders = async ({ status } = {}) => {
  const params = [];
  let whereSql = '';
  if (status && status !== 'all') {
    params.push(status);
    whereSql = 'WHERE o.order_status = $1';
  }

  const res = await query(
    `SELECT o.*,
            u.full_name AS customer_name,
            d.id AS delivery_id, d.status AS delivery_status, d.driver_name, d.scheduled_date
     FROM orders o
     JOIN users u ON u.id = o.user_id
     LEFT JOIN deliveries d ON d.order_id = o.id
     ${whereSql}
     ORDER BY o.created_at DESC`,
    params
  );

  return res.rows.map((r) => ({
    id: r.id,
    orderNumber: r.order_number,
    customerName: r.customer_name,
    orderType: r.order_type,
    orderStatus: r.order_status,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    totalAmount: Number(r.total_amount),
    shippingCity: r.shipping_city,
    shippingStreetAddress: r.shipping_street_address,
    deliveryId: r.delivery_id || null,
    deliveryStatus: r.delivery_status || 'pending',
    driverName: r.driver_name || null,
    scheduledDate: r.scheduled_date || null,
    createdAt: r.created_at,
  }));
};

export const adminUpdateOrderStatus = async (orderId, orderStatus) => {
  const numericId = Number.parseInt(orderId, 10);
  if (Number.isNaN(numericId)) throw new AppError('Invalid order ID', 400);

  const res = await query(
    'UPDATE orders SET order_status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, order_number, order_status',
    [orderStatus, numericId]
  );
  if (res.rowCount === 0) throw new AppError('Order not found', 404);
  return res.rows[0];
};

// Deliveries
export const listDeliveries = async ({ status } = {}) => {
  const params = [];
  let whereSql = '';
  if (status && status !== 'all') {
    params.push(status);
    whereSql = 'WHERE d.status = $1';
  }

  const res = await query(
    `SELECT d.*, o.order_number, o.shipping_recipient_name, o.shipping_phone
     FROM deliveries d
     JOIN orders o ON o.id = d.order_id
     ${whereSql}
     ORDER BY d.created_at DESC`,
    params
  );

  return res.rows.map((d) => ({
    id: d.id,
    orderId: d.order_id,
    orderNumber: d.order_number,
    recipientName: d.shipping_recipient_name,
    recipientPhone: d.shipping_phone,
    driverName: d.driver_name,
    driverPhone: d.driver_phone,
    vehicleInfo: d.vehicle_info,
    deliveryAddress: d.delivery_address,
    deliveryCharge: Number(d.delivery_charge),
    scheduledDate: d.scheduled_date,
    status: d.status,
    deliveryNotes: d.delivery_notes,
    confirmedAt: d.confirmed_at,
    createdAt: d.created_at,
  }));
};

export const assignDelivery = async (payload) => {
  const orderRes = await query(
    'SELECT id, shipping_street_address, shipping_city, delivery_charge FROM orders WHERE id = $1 LIMIT 1',
    [payload.orderId]
  );
  if (orderRes.rowCount === 0) {
    throw new AppError('Order not found', 404);
  }
  const order = orderRes.rows[0];
  const fullAddress = `${order.shipping_street_address}, ${order.shipping_city}`;
  const charge =
    payload.deliveryCharge !== undefined
      ? payload.deliveryCharge
      : Number(order.delivery_charge || 0);
  const nextStatus = payload.driverName ? 'assigned' : 'pending';

  const res = await query(
    `INSERT INTO deliveries (
       order_id, driver_name, driver_phone, vehicle_info,
       delivery_address, delivery_charge, scheduled_date, status, delivery_notes
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (order_id) DO UPDATE
     SET driver_name = COALESCE(EXCLUDED.driver_name, deliveries.driver_name),
         driver_phone = COALESCE(EXCLUDED.driver_phone, deliveries.driver_phone),
         vehicle_info = COALESCE(EXCLUDED.vehicle_info, deliveries.vehicle_info),
         delivery_charge = EXCLUDED.delivery_charge,
         scheduled_date = COALESCE(EXCLUDED.scheduled_date, deliveries.scheduled_date),
         status = CASE WHEN deliveries.status = 'pending' AND EXCLUDED.driver_name IS NOT NULL THEN 'assigned' ELSE deliveries.status END,
         delivery_notes = COALESCE(EXCLUDED.delivery_notes, deliveries.delivery_notes),
         updated_at = NOW()
     RETURNING *`,
    [
      payload.orderId,
      payload.driverName || null,
      payload.driverPhone || null,
      payload.vehicleInfo || null,
      fullAddress,
      charge,
      payload.scheduledDate || null,
      nextStatus,
      payload.deliveryNotes || null,
    ]
  );

  return res.rows[0];
};

export const updateDeliveryStatus = async (deliveryId, { status, deliveryNotes }) => {
  const numericId = Number.parseInt(deliveryId, 10);
  if (Number.isNaN(numericId)) throw new AppError('Invalid delivery ID', 400);

  return withTransaction(async (client) => {
    const existingRes = await client.query('SELECT * FROM deliveries WHERE id = $1 FOR UPDATE', [
      numericId,
    ]);
    if (existingRes.rowCount === 0) throw new AppError('Delivery record not found', 404);

    const updatedRes =
      status === 'delivered'
        ? await client.query(
            `UPDATE deliveries
             SET status = $1,
                 delivery_notes = COALESCE($2, delivery_notes),
                 confirmed_at = NOW(),
                 updated_at = NOW()
             WHERE id = $3
             RETURNING *`,
            [status, deliveryNotes || null, numericId]
          )
        : await client.query(
            `UPDATE deliveries
             SET status = $1,
                 delivery_notes = COALESCE($2, delivery_notes),
                 updated_at = NOW()
             WHERE id = $3
             RETURNING *`,
            [status, deliveryNotes || null, numericId]
          );
    const delivery = updatedRes.rows[0];

    if (status === 'dispatched' || status === 'in_transit') {
      await client.query(
        "UPDATE orders SET order_status = 'shipped', updated_at = NOW() WHERE id = $1 AND order_status IN ('pending', 'confirmed', 'processing')",
        [delivery.order_id]
      );
    } else if (status === 'delivered') {
      await client.query(
        "UPDATE orders SET order_status = 'delivered', updated_at = NOW() WHERE id = $1",
        [delivery.order_id]
      );
    }

    return delivery;
  });
};

// Installations
export const listInstallations = async (user) => {
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const res = await query(
    `SELECT ia.*, o.order_number, o.user_id
     FROM installation_appointments ia
     JOIN orders o ON o.id = ia.order_id
     ${isAdmin ? '' : 'WHERE o.user_id = $1'}
     ORDER BY ia.scheduled_date DESC`,
    isAdmin ? [] : [user.id]
  );
  return res.rows;
};

export const scheduleInstallation = async (payload) => {
  const orderCheck = await query('SELECT id FROM orders WHERE id = $1 LIMIT 1', [payload.orderId]);
  if (orderCheck.rowCount === 0) throw new AppError('Order not found', 404);

  const res = await query(
    `INSERT INTO installation_appointments (
       order_id, scheduled_date, technician_name, technician_phone, status, notes
     )
     VALUES ($1, $2, $3, $4, 'scheduled', $5)
     RETURNING *`,
    [
      payload.orderId,
      payload.scheduledDate,
      payload.technicianName || null,
      payload.technicianPhone || null,
      payload.notes || null,
    ]
  );
  return res.rows[0];
};

export const updateInstallationStatus = async (id, { status, notes }) => {
  const numericId = Number.parseInt(id, 10);
  const res = await query(
    `UPDATE installation_appointments
     SET status = $1, notes = COALESCE($2, notes), updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [status, notes || null, numericId]
  );
  if (res.rowCount === 0) throw new AppError('Installation appointment not found', 404);
  return res.rows[0];
};

// Custom Furniture / Made-to-Order
export const listCustomOrders = async (user) => {
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const res = await query(
    `SELECT cfo.*, u.full_name AS customer_name
     FROM custom_furniture_orders cfo
     JOIN users u ON u.id = cfo.user_id
     ${isAdmin ? '' : 'WHERE cfo.user_id = $1'}
     ORDER BY cfo.created_at DESC`,
    isAdmin ? [] : [user.id]
  );
  return res.rows;
};

export const createCustomOrder = async (userId, payload) => {
  const res = await query(
    `INSERT INTO custom_furniture_orders (
       order_id, user_id, title, dimensions, material, finish, specifications, estimated_completion_date
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      payload.orderId || null,
      userId,
      payload.title,
      payload.dimensions || null,
      payload.material || null,
      payload.finish || null,
      payload.specifications,
      payload.estimatedCompletionDate || null,
    ]
  );
  return res.rows[0];
};

export const updateCustomProductionStatus = async (id, payload) => {
  const numericId = Number.parseInt(id, 10);
  const res = await query(
    `UPDATE custom_furniture_orders
     SET production_status = $1,
         estimated_completion_date = COALESCE($2, estimated_completion_date),
         updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [payload.productionStatus, payload.estimatedCompletionDate || null, numericId]
  );
  if (res.rowCount === 0) throw new AppError('Custom furniture order not found', 404);
  return res.rows[0];
};

// Warranties
export const listWarranties = async (user) => {
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const res = await query(
    `SELECT w.*, o.order_number, oi.product_name, oi.variant_name, oi.sku
     FROM warranties w
     JOIN orders o ON o.id = w.order_id
     JOIN order_items oi ON oi.id = w.order_item_id
     ${isAdmin ? '' : 'WHERE w.user_id = $1'}
     ORDER BY w.created_at DESC`,
    isAdmin ? [] : [user.id]
  );
  return res.rows;
};

export const registerWarranty = async (user, payload) => {
  const itemRes = await query(
    `SELECT oi.id, oi.order_id, o.user_id
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE oi.id = $1 AND oi.order_id = $2
     LIMIT 1`,
    [payload.orderItemId, payload.orderId]
  );
  if (itemRes.rowCount === 0) throw new AppError('Order item not found', 404);

  const row = itemRes.rows[0];
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  if (!isAdmin && row.user_id !== user.id) {
    throw new AppError('Forbidden: cannot register warranty for another user order', 403);
  }

  const serialNumber = `SW-WRN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const months = payload.warrantyMonths || 120;
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + months);

  const res = await query(
    `INSERT INTO warranties (order_id, order_item_id, user_id, serial_number, warranty_months, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      payload.orderId,
      payload.orderItemId,
      row.user_id,
      serialNumber,
      months,
      expiresAt.toISOString().slice(0, 10),
    ]
  );
  return res.rows[0];
};

// Return Requests
export const listReturnRequests = async (user) => {
  const isAdmin = user.role === 'admin' || user.role === 'staff';
  const res = await query(
    `SELECT rr.*, o.order_number, u.full_name AS customer_name
     FROM return_requests rr
     JOIN orders o ON o.id = rr.order_id
     JOIN users u ON u.id = rr.user_id
     ${isAdmin ? '' : 'WHERE rr.user_id = $1'}
     ORDER BY rr.created_at DESC`,
    isAdmin ? [] : [user.id]
  );
  return res.rows;
};

export const createReturnRequest = async (userId, payload) => {
  const orderCheck = await query('SELECT id, user_id FROM orders WHERE id = $1 LIMIT 1', [
    payload.orderId,
  ]);
  if (orderCheck.rowCount === 0) throw new AppError('Order not found', 404);
  if (orderCheck.rows[0].user_id !== userId) {
    throw new AppError('Forbidden: cannot request return for another user order', 403);
  }

  const res = await query(
    `INSERT INTO return_requests (order_id, user_id, reason)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [payload.orderId, userId, payload.reason]
  );
  return res.rows[0];
};

export const reviewReturnRequest = async (id, adminUserId, payload) => {
  const numericId = Number.parseInt(id, 10);
  const res = await query(
    `UPDATE return_requests
     SET status = $1, admin_notes = COALESCE($2, admin_notes), reviewed_by = $3, updated_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [payload.status, payload.adminNotes || null, adminUserId, numericId]
  );
  if (res.rowCount === 0) throw new AppError('Return request not found', 404);
  return res.rows[0];
};
