import request from 'supertest';
import app from '../src/app.js';
import { closePool, query } from '../src/database/pool.js';

const suffix = Date.now();
const customerEmail = `ops_cust_${suffix}@example.com`;
const password = 'Password123!';

describe('Phase 7 — Suppliers, Purchase Orders, Payments, Refunds, Deliveries & Fulfillment', () => {
  let adminToken = '';
  let customerToken = '';
  let customerId = null;
  let supplierId = null;
  let warehouseId = null;
  let categoryId = null;
  let productId = null;
  let variantId = null;
  let poId = null;
  let poItemId = null;
  let orderId = null;
  let orderItemId = null;
  let deliveryId = null;

  beforeAll(async () => {
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    adminToken = adminLogin.body.data.accessToken;

    const custReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Fulfillment Tester',
      email: customerEmail,
      phone: `98${String(suffix).slice(-8)}`,
      password,
    });
    customerToken = custReg.body.data.accessToken;
    customerId = custReg.body.data.user.id;

    const whRes = await request(app)
      .post('/api/v1/warehouses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Ops WH ${suffix}`,
        code: `OPS-WH-${suffix}`,
        address: 'Balaju',
        city: 'Kathmandu',
      });
    warehouseId = whRes.body.data.warehouse.id;

    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Ops Cat ${suffix}` });
    categoryId = catRes.body.data.category.id;

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId,
        name: `Ops Wardrobe ${suffix}`,
        variants: [
          {
            sku: `OPS-SKU-${suffix}`,
            variantName: 'Walnut 3-Door',
            retailPrice: 100000,
          },
        ],
      });
    productId = prodRes.body.data.product.id;
    variantId = prodRes.body.data.product.variants[0].id;
  });

  afterAll(async () => {
    if (orderId) await query('DELETE FROM orders WHERE id = $1', [orderId]);
    if (poId) await query('DELETE FROM purchase_orders WHERE id = $1', [poId]);
    if (supplierId) await query('DELETE FROM suppliers WHERE id = $1', [supplierId]);
    if (productId) await query('DELETE FROM products WHERE id = $1', [productId]);
    if (categoryId) await query('DELETE FROM categories WHERE id = $1', [categoryId]);
    if (warehouseId) await query('DELETE FROM warehouses WHERE id = $1', [warehouseId]);
    if (customerId) await query('DELETE FROM users WHERE id = $1', [customerId]);
    await closePool();
  });

  it('1. creates supplier, purchase order, approves, and receives goods partially then fully into inventory', async () => {
    const supRes = await request(app)
      .post('/api/v1/suppliers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Nepal Timber Mills ${suffix}`,
        code: `NTM-${suffix}`,
        contactName: 'Ram Bahadur',
        phone: '9841009999',
        address: 'Hetauda Industrial District',
        city: 'Hetauda',
        suppliedProducts: 'Seasoned Walnut & Oak Planks',
      });
    expect(supRes.status).toBe(201);
    supplierId = supRes.body.data.supplier.id;

    const poRes = await request(app)
      .post('/api/v1/purchase-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplierId,
        warehouseId,
        status: 'submitted',
        items: [{ variantId, orderedQty: 10, unitCost: 60000 }],
      });
    expect(poRes.status).toBe(201);
    poId = poRes.body.data.purchaseOrder.id;
    poItemId = poRes.body.data.purchaseOrder.items[0].id;

    const approveRes = await request(app)
      .patch(`/api/v1/purchase-orders/${poId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.purchaseOrder.status).toBe('approved');

    // Partial receipt of 4 units
    const partialRes = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/receive`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ items: [{ itemId: poItemId, receiveQty: 4 }] });
    expect(partialRes.status).toBe(200);
    expect(partialRes.body.data.purchaseOrder.status).toBe('partially_received');

    // Remaining receipt of 6 units
    const fullRes = await request(app)
      .post(`/api/v1/purchase-orders/${poId}/receive`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ items: [{ itemId: poItemId, receiveQty: 6 }] });
    expect(fullRes.status).toBe(200);
    expect(fullRes.body.data.purchaseOrder.status).toBe('received');

    // Inventory now has 10 available units & purchase movement history
    const invRes = await request(app).get(`/api/v1/inventory/${variantId}`);
    expect(invRes.body.data.inventory.availableQty).toBe(10);

    const movRes = await request(app)
      .get('/api/v1/inventory/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ variantId });
    expect(movRes.body.data.movements.filter((m) => m.movementType === 'purchase').length).toBe(2);
  });

  it('2. handles partial payments, explicit confirmation, idempotent callback, and refunds', async () => {
    // Customer places an order for 1 unit (total = NPR 100,000)
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variantId, quantity: 1 });

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        shippingAddress: {
          recipientName: 'Fulfillment Tester',
          phone: '9800009999',
          city: 'Kathmandu',
          streetAddress: 'Baneshwor',
        },
        deliveryMethod: 'white_glove',
        paymentMethod: 'bank_transfer',
      });
    expect(orderRes.status).toBe(201);
    orderId = orderRes.body.data.order.id;

    // 1st partial payment: NPR 40,000 (starts as pending)
    const p1Res = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId,
        paymentMethod: 'bank_transfer',
        provider: 'manual_bank',
        amount: 40000,
        paymentReference: `TXN-1-${suffix}`,
      });
    expect(p1Res.status).toBe(201);
    expect(p1Res.body.data.payment.status).toBe('pending');
    const p1Id = p1Res.body.data.payment.id;

    // Admin confirms 1st partial payment -> order paymentStatus becomes 'partial'
    const c1Res = await request(app)
      .post(`/api/v1/payments/${p1Id}/confirm`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'successful' });
    expect(c1Res.status).toBe(200);
    expect(c1Res.body.data.orderPaymentStatus).toBe('partial');

    // 2nd payment via digital callback: NPR 60,000
    const p2Res = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId,
        paymentMethod: 'digital_payment',
        provider: 'esewa',
        amount: 60000,
        paymentReference: `ESEWA-${suffix}`,
      });
    const p2Id = p2Res.body.data.payment.id;

    const cbKey = `CB-${suffix}`;

    // Unauthenticated callback without X-Webhook-Secret must fail (401)
    const unauthCb = await request(app)
      .post('/api/v1/payments/callback/esewa')
      .send({
        paymentId: p2Id,
        status: 'successful',
        idempotencyKey: cbKey,
      });
    expect(unauthCb.status).toBe(401);

    const cbRes = await request(app)
      .post('/api/v1/payments/callback/esewa')
      .set('X-Webhook-Secret', process.env.PAYMENT_WEBHOOK_SECRET)
      .send({
        paymentId: p2Id,
        status: 'successful',
        providerReference: `ESEWA-CONF-${suffix}`,
        idempotencyKey: cbKey,
      });
    expect(cbRes.status).toBe(200);
    expect(cbRes.body.data.orderPaymentStatus).toBe('paid');

    // Idempotent replay of callback returns idempotentReplay: true
    const cbReplay = await request(app)
      .post('/api/v1/payments/callback/esewa')
      .set('X-Webhook-Secret', process.env.PAYMENT_WEBHOOK_SECRET)
      .send({
        paymentId: p2Id,
        status: 'successful',
        idempotencyKey: cbKey,
      });
    expect(cbReplay.status).toBe(200);
    expect(cbReplay.body.data.idempotentReplay).toBe(true);

    // Refund NPR 60,000 on p2 -> order paymentStatus becomes 'partial' (40k remaining)
    const refRes = await request(app)
      .post(`/api/v1/payments/${p2Id}/refund`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        amount: 60000,
        reason: 'Customer requested partial refund',
      });
    expect(refRes.status).toBe(201);
    expect(refRes.body.data.orderPaymentStatus).toBe('partial');
  });

  it('3. assigns delivery, transitions delivery statuses, and supports furniture fulfillment', async () => {
    const delRes = await request(app)
      .post('/api/v1/deliveries')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        orderId,
        driverName: 'Bikash Tamang',
        driverPhone: '9841223344',
        vehicleInfo: 'Ba 2 Cha 4412',
        scheduledDate: '2026-12-15',
      });
    expect(delRes.status).toBe(201);
    deliveryId = delRes.body.data.delivery.id;

    const dispRes = await request(app)
      .patch(`/api/v1/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'dispatched' });
    expect(dispRes.status).toBe(200);
    expect(dispRes.body.data.delivery.status).toBe('dispatched');

    const delivRes = await request(app)
      .patch(`/api/v1/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'delivered' });
    expect(delivRes.status).toBe(200);
    expect(delivRes.body.data.delivery.status).toBe('delivered');

    // Installation scheduling + Warranty registration + Return request
    const instRes = await request(app)
      .post('/api/v1/fulfillment/installations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        orderId,
        scheduledDate: '2026-12-16T10:00:00Z',
        technicianName: 'Hari Carpenter',
      });
    expect(instRes.status).toBe(201);

    const orderDetail = await request(app)
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    orderItemId = orderDetail.body.data.order.items[0].id;
    expect(orderDetail.body.data.order.orderStatus).toBe('delivered');

    const warRes = await request(app)
      .post('/api/v1/fulfillment/warranties')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId, orderItemId });
    expect(warRes.status).toBe(201);
    expect(warRes.body.data.warranty.serial_number).toMatch(/^SW-WRN-/);

    const retRes = await request(app)
      .post('/api/v1/fulfillment/returns')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId, reason: 'Minor corner scratch during transport' });
    expect(retRes.status).toBe(201);
  });
});
