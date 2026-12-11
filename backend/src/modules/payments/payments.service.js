import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

const formatPayment = (row) => ({
  id: row.id,
  orderId: row.order_id,
  orderNumber: row.order_number || null,
  paymentMethod: row.payment_method,
  provider: row.provider,
  amount: Number(row.amount),
  status: row.status,
  paymentReference: row.payment_reference,
  confirmedBy: row.confirmed_by,
  confirmedAt: row.confirmed_at,
  notes: row.notes,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const formatRefund = (row) => ({
  id: row.id,
  paymentId: row.payment_id,
  orderId: row.order_id,
  amount: Number(row.amount),
  reason: row.reason,
  refundReference: row.refund_reference,
  status: row.status,
  processedBy: row.processed_by,
  createdAt: row.created_at,
});

const syncOrderPaymentStatusInTx = async (client, orderId) => {
  const orderRes = await client.query('SELECT total_amount FROM orders WHERE id = $1 LIMIT 1', [
    orderId,
  ]);
  const totalAmount = Number(orderRes.rows[0].total_amount);

  const sumsRes = await client.query(
    `SELECT
       COALESCE(SUM(amount) FILTER (WHERE status = 'successful'), 0)::numeric AS paid_sum,
       COALESCE(SUM(amount) FILTER (WHERE status = 'refunded'), 0)::numeric AS refunded_payment_sum,
       COUNT(*) FILTER (WHERE status = 'failed')::int AS failed_count,
       COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_count
     FROM payments
     WHERE order_id = $1`,
    [orderId]
  );

  const refundsRes = await client.query(
    "SELECT COALESCE(SUM(amount), 0)::numeric AS total_refunded FROM refunds WHERE order_id = $1 AND status = 'processed'",
    [orderId]
  );

  const paidSum = Number(sumsRes.rows[0].paid_sum);
  const refundedPaymentSum = Number(sumsRes.rows[0].refunded_payment_sum);
  const totalRefunded = Number(refundsRes.rows[0].total_refunded);
  const netPaid = Math.max(0, paidSum + refundedPaymentSum - totalRefunded);

  let nextOrderPaymentStatus = 'pending';
  if (totalRefunded > 0 && netPaid <= 0) {
    nextOrderPaymentStatus = 'refunded';
  } else if (netPaid >= totalAmount && totalAmount > 0) {
    nextOrderPaymentStatus = 'paid';
  } else if (netPaid > 0) {
    nextOrderPaymentStatus = 'partial';
  } else if (sumsRes.rows[0].pending_count === 0 && sumsRes.rows[0].failed_count > 0) {
    nextOrderPaymentStatus = 'failed';
  }

  await client.query('UPDATE orders SET payment_status = $1, updated_at = NOW() WHERE id = $2', [
    nextOrderPaymentStatus,
    orderId,
  ]);

  return nextOrderPaymentStatus;
};

export const listPayments = async ({ orderId, status } = {}) => {
  const conditions = [];
  const params = [];

  if (orderId) {
    params.push(Number.parseInt(orderId, 10));
    conditions.push(`p.order_id = $${params.length}`);
  }
  if (status && status !== 'all') {
    params.push(status);
    conditions.push(`p.status = $${params.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query(
    `SELECT p.*, o.order_number
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     ${whereSql}
     ORDER BY p.created_at DESC`,
    params
  );

  return res.rows.map(formatPayment);
};

export const createPaymentAttempt = async (user, payload, headerIdempotencyKey = null) => {
  const idempotencyKey = headerIdempotencyKey || payload.idempotencyKey || null;

  if (idempotencyKey) {
    const existingRes = await query('SELECT * FROM payments WHERE idempotency_key = $1 LIMIT 1', [
      idempotencyKey,
    ]);
    if (existingRes.rowCount > 0) {
      return { payment: formatPayment(existingRes.rows[0]), idempotentReplay: true };
    }
  }

  const orderRes = await query('SELECT id, user_id, total_amount FROM orders WHERE id = $1 LIMIT 1', [
    payload.orderId,
  ]);
  if (orderRes.rowCount === 0) {
    throw new AppError('Order not found', 404);
  }
  const order = orderRes.rows[0];

  const isAdminOrStaff = user.role === 'admin' || user.role === 'staff';
  if (!isAdminOrStaff && order.user_id !== user.id) {
    throw new AppError('Forbidden: cannot record payment for another user order', 403);
  }

  // Always starts as 'pending' — never mark successful without confirmation
  const res = await query(
    `INSERT INTO payments (
       order_id, payment_method, provider, amount, status,
       payment_reference, idempotency_key, notes
     )
     VALUES ($1, $2, $3, $4, 'pending', $5, $6, $7)
     RETURNING *`,
    [
      payload.orderId,
      payload.paymentMethod,
      payload.provider || null,
      payload.amount,
      payload.paymentReference || null,
      idempotencyKey,
      payload.notes || null,
    ]
  );

  return { payment: formatPayment(res.rows[0]), idempotentReplay: false };
};

export const confirmPayment = async (paymentId, adminUserId, payload) => {
  const numericId = Number.parseInt(paymentId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid payment ID', 400);
  }

  return withTransaction(async (client) => {
    const payRes = await client.query('SELECT * FROM payments WHERE id = $1 FOR UPDATE', [
      numericId,
    ]);
    if (payRes.rowCount === 0) {
      throw new AppError('Payment record not found', 404);
    }
    const payment = payRes.rows[0];

    if (payment.status !== 'pending') {
      throw new AppError(`Cannot confirm payment in status "${payment.status}"`, 400);
    }

    const updatedRes = await client.query(
      `UPDATE payments
       SET status = $1,
           payment_reference = COALESCE($2, payment_reference),
           notes = COALESCE($3, notes),
           confirmed_by = $4,
           confirmed_at = NOW(),
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [
        payload.status,
        payload.paymentReference || null,
        payload.notes || null,
        adminUserId,
        numericId,
      ]
    );

    const orderPaymentStatus = await syncOrderPaymentStatusInTx(client, payment.order_id);

    return {
      payment: formatPayment(updatedRes.rows[0]),
      orderPaymentStatus,
    };
  });
};

export const processProviderCallback = async (provider, payload) => {
  return withTransaction(async (client) => {
    // Idempotency check on callback
    const dupRes = await client.query(
      'SELECT * FROM payments WHERE idempotency_key = $1 LIMIT 1',
      [payload.idempotencyKey]
    );
    if (dupRes.rowCount > 0 && dupRes.rows[0].status !== 'pending') {
      return { payment: formatPayment(dupRes.rows[0]), idempotentReplay: true };
    }

    let payRes;
    if (payload.paymentId) {
      payRes = await client.query('SELECT * FROM payments WHERE id = $1 FOR UPDATE', [
        payload.paymentId,
      ]);
    } else if (payload.paymentReference) {
      payRes = await client.query(
        'SELECT * FROM payments WHERE payment_reference = $1 FOR UPDATE',
        [payload.paymentReference]
      );
    } else {
      throw new AppError('paymentId or paymentReference is required', 400);
    }

    if (payRes.rowCount === 0) {
      throw new AppError('Payment record not found for callback', 404);
    }

    const payment = payRes.rows[0];
    if (payment.status !== 'pending') {
      return { payment: formatPayment(payment), idempotentReplay: true };
    }

    const updatedRes = await client.query(
      `UPDATE payments
       SET status = $1,
           provider = COALESCE($2, provider),
           payment_reference = COALESCE($3, payment_reference),
           idempotency_key = COALESCE(idempotency_key, $4),
           confirmed_at = NOW(),
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [
        payload.status,
        provider,
        payload.providerReference || null,
        payload.idempotencyKey,
        payment.id,
      ]
    );

    const orderPaymentStatus = await syncOrderPaymentStatusInTx(client, payment.order_id);

    return {
      payment: formatPayment(updatedRes.rows[0]),
      orderPaymentStatus,
      idempotentReplay: false,
    };
  });
};

export const createRefund = async (paymentId, adminUserId, payload) => {
  const numericId = Number.parseInt(paymentId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid payment ID', 400);
  }

  return withTransaction(async (client) => {
    const payRes = await client.query('SELECT * FROM payments WHERE id = $1 FOR UPDATE', [
      numericId,
    ]);
    if (payRes.rowCount === 0) {
      throw new AppError('Payment record not found', 404);
    }
    const payment = payRes.rows[0];

    if (payment.status !== 'successful') {
      throw new AppError('Only successful payments can be refunded', 400);
    }

    const prevRefundsRes = await client.query(
      "SELECT COALESCE(SUM(amount), 0)::numeric AS refunded_sum FROM refunds WHERE payment_id = $1 AND status = 'processed'",
      [numericId]
    );
    const alreadyRefunded = Number(prevRefundsRes.rows[0].refunded_sum);
    const refundableRemaining = Number((Number(payment.amount) - alreadyRefunded).toFixed(2));

    if (payload.amount > refundableRemaining) {
      throw new AppError(
        `Refund amount (NPR ${payload.amount}) exceeds refundable balance (NPR ${refundableRemaining})`,
        409
      );
    }

    const refundRes = await client.query(
      `INSERT INTO refunds (
         payment_id, order_id, amount, reason, refund_reference, status, processed_by
       )
       VALUES ($1, $2, $3, $4, $5, 'processed', $6)
       RETURNING *`,
      [
        numericId,
        payment.order_id,
        payload.amount,
        payload.reason,
        payload.refundReference || `REF-${Date.now()}`,
        adminUserId,
      ]
    );

    if (alreadyRefunded + payload.amount >= Number(payment.amount)) {
      await client.query("UPDATE payments SET status = 'refunded', updated_at = NOW() WHERE id = $1", [
        numericId,
      ]);
    }

    const orderPaymentStatus = await syncOrderPaymentStatusInTx(client, payment.order_id);

    return {
      refund: formatRefund(refundRes.rows[0]),
      orderPaymentStatus,
    };
  });
};
