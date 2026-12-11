import request from 'supertest';
import app from '../src/app.js';
import { closePool, query } from '../src/database/pool.js';

const suffix = Date.now();
const customerEmail = `ord_cust_${suffix}@example.com`;
const password = 'Password123!';

describe('Phase 5 — Cart, Checkout, Orders, Addresses & Wishlist', () => {
  let adminToken = '';
  let customerToken = '';
  let customerId = null;
  let categoryId = null;
  let productId = null;
  let variantId = null;
  let warehouseId = null;
  let addressId = null;
  let createdOrderId = null;
  let createdOrderNumber = null;

  beforeAll(async () => {
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    adminToken = adminLogin.body.data.accessToken;

    const custReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Order Tester',
      email: customerEmail,
      phone: `98${String(suffix).slice(-8)}`,
      password,
    });
    customerToken = custReg.body.data.accessToken;
    customerId = custReg.body.data.user.id;

    // Create warehouse, category, product, variant, and stock
    const whRes = await request(app)
      .post('/api/v1/warehouses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Order WH ${suffix}`,
        code: `ORD-WH-${suffix}`,
        address: 'Kathmandu',
        city: 'Kathmandu',
      });
    warehouseId = whRes.body.data.warehouse.id;

    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Order Cat ${suffix}` });
    categoryId = catRes.body.data.category.id;

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId,
        name: `Order Oak Chair ${suffix}`,
        variants: [
          {
            sku: `ORD-SKU-${suffix}`,
            variantName: 'Natural Oak',
            retailPrice: 25000,
          },
        ],
      });
    productId = prodRes.body.data.product.id;
    variantId = prodRes.body.data.product.variants[0].id;

    // Add 10 units to warehouse
    await request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId,
        movementType: 'purchase',
        quantity: 10,
        reason: 'Test stock',
        referenceType: 'test_seed',
        referenceId: `ORD-SEED-${suffix}`,
      });
  });

  afterAll(async () => {
    if (createdOrderId) await query('DELETE FROM orders WHERE id = $1', [createdOrderId]);
    if (productId) await query('DELETE FROM products WHERE id = $1', [productId]);
    if (categoryId) await query('DELETE FROM categories WHERE id = $1', [categoryId]);
    if (warehouseId) await query('DELETE FROM warehouses WHERE id = $1', [warehouseId]);
    if (customerId) await query('DELETE FROM users WHERE id = $1', [customerId]);
    await closePool();
  });

  it('1. manages customer addresses and wishlist', async () => {
    const addrRes = await request(app)
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        label: 'Home',
        recipientName: 'Order Tester',
        phone: '9841000001',
        province: 'Bagmati',
        city: 'Kathmandu',
        streetAddress: 'Jhamsikhel, Ward 3',
        isDefault: true,
      });
    expect(addrRes.status).toBe(201);
    addressId = addrRes.body.data.address.id;

    const wishAdd = await request(app)
      .post('/api/v1/wishlist')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId });
    expect(wishAdd.status).toBe(201);

    const wishList = await request(app)
      .get('/api/v1/wishlist')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(wishList.status).toBe(200);
    expect(wishList.body.data.items.some((w) => w.productId === productId)).toBe(true);
  });

  it('2. performs cart operations and recalculates prices & delivery charge on backend', async () => {
    // Add 2 units (2 * 25,000 = 50,000 < 75,000 => deliveryCharge = 1500)
    const addRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variantId, quantity: 2 });

    expect(addRes.status).toBe(201);
    expect(addRes.body.data.cart.summary.subtotalAmount).toBe(50000);
    expect(addRes.body.data.cart.summary.deliveryCharge).toBe(1500);
    expect(addRes.body.data.cart.summary.totalAmount).toBe(51500);

    const itemId = addRes.body.data.cart.items[0].id;

    // Update quantity to 3 (3 * 25,000 = 75,000 => complimentary delivery = 0)
    const updRes = await request(app)
      .patch(`/api/v1/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 3 });

    expect(updRes.status).toBe(200);
    expect(updRes.body.data.cart.summary.subtotalAmount).toBe(75000);
    expect(updRes.body.data.cart.summary.deliveryCharge).toBe(0);
    expect(updRes.body.data.cart.summary.totalAmount).toBe(75000);

    // Exceeding available stock (10) must fail with 409
    const overRes = await request(app)
      .patch(`/api/v1/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 15 });
    expect(overRes.status).toBe(409);
  });

  it('3. places order transactionally, reserves stock, handles idempotency, and clears cart', async () => {
    const idemKey = `IDEM-${suffix}`;

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Idempotency-Key', idemKey)
      .send({
        addressId,
        deliveryMethod: 'white_glove',
        paymentMethod: 'cod',
        deliveryNotes: 'Call before arrival',
      });

    expect(orderRes.status).toBe(201);
    const order = orderRes.body.data.order;
    createdOrderId = order.id;
    createdOrderNumber = order.orderNumber;

    expect(order.orderNumber).toMatch(/^SI-\d{8}-/);
    expect(order.subtotalAmount).toBe(75000);
    expect(order.totalAmount).toBe(75000);
    expect(order.paymentStatus).toBe('pending');
    expect(order.items).toHaveLength(1);
    expect(order.items[0].sku).toBe(`ORD-SKU-${suffix}`);
    expect(order.items[0].unitPrice).toBe(25000);

    // Stock must be reserved (10 physical - 3 reserved = 7 available)
    const invRes = await request(app).get(`/api/v1/inventory/${variantId}`);
    expect(invRes.body.data.inventory.reservedQty).toBe(3);
    expect(invRes.body.data.inventory.availableQty).toBe(7);

    // Cart must now be empty
    const cartRes = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(cartRes.body.data.cart.items).toHaveLength(0);

    // Idempotency replay returns the same order (200) without reserving additional stock
    const replayRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Idempotency-Key', idemKey)
      .send({
        addressId,
        deliveryMethod: 'white_glove',
        paymentMethod: 'cod',
      });
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.data.order.id).toBe(createdOrderId);

    const invAfterReplay = await request(app).get(`/api/v1/inventory/${variantId}`);
    expect(invAfterReplay.body.data.inventory.reservedQty).toBe(3);
  });

  it('4. retrieves order history and order details', async () => {
    const listRes = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.orders.some((o) => o.id === createdOrderId)).toBe(true);

    const detailRes = await request(app)
      .get(`/api/v1/orders/${createdOrderNumber}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.order.orderNumber).toBe(createdOrderNumber);
  });
});
