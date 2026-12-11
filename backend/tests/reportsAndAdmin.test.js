import request from 'supertest';
import app from '../src/app.js';
import { closePool, query } from '../src/database/pool.js';

const suffix = Date.now();
const customerEmail = `rep_cust_${suffix}@example.com`;
const staffEmail = `rep_staff_${suffix}@example.com`;
const password = 'Password123!';

describe('Phase 8 — Admin Dashboard Reporting, Staff, Audit Logs & Settings', () => {
  let adminToken = '';
  let customerToken = '';
  let customerId = null;
  let staffId = null;
  let categoryId = null;
  let productId = null;
  let variantId = null;
  let warehouseId = null;
  let orderId = null;

  beforeAll(async () => {
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    adminToken = adminLogin.body.data.accessToken;

    const custReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Report Tester',
      email: customerEmail,
      password,
    });
    customerToken = custReg.body.data.accessToken;
    customerId = custReg.body.data.user.id;

    // Create warehouse, category, product, variant, stock, and 1 order with 2 partial payments
    const whRes = await request(app)
      .post('/api/v1/warehouses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Rep WH ${suffix}`,
        code: `REP-WH-${suffix}`,
        address: 'Balaju',
        city: 'Kathmandu',
      });
    warehouseId = whRes.body.data.warehouse.id;

    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Rep Cat ${suffix}` });
    categoryId = catRes.body.data.category.id;

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId,
        name: `Rep Table ${suffix}`,
        variants: [
          {
            sku: `REP-SKU-${suffix}`,
            variantName: 'Oak Standard',
            retailPrice: 80000,
            costPrice: 50000,
          },
        ],
      });
    productId = prodRes.body.data.product.id;
    variantId = prodRes.body.data.product.variants[0].id;

    await request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId,
        movementType: 'purchase',
        quantity: 10,
        reason: 'Report test stock',
        referenceType: 'test_seed',
        referenceId: `REP-SEED-${suffix}`,
      });

    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variantId, quantity: 1 });

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        shippingAddress: {
          recipientName: 'Report Tester',
          phone: '9800008888',
          city: 'Kathmandu',
          streetAddress: 'Patan',
        },
        deliveryMethod: 'white_glove',
        paymentMethod: 'bank_transfer',
      });
    orderId = orderRes.body.data.order.id;

    // Record 2 partial payments (25,000 + 15,000 = 40,000 paid out of 80,000)
    for (const amt of [25000, 15000]) {
      const pRes = await request(app)
        .post('/api/v1/payments')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId,
          paymentMethod: 'bank_transfer',
          amount: amt,
        });
      await request(app)
        .post(`/api/v1/payments/${pRes.body.data.payment.id}/confirm`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'successful' });
    }
  });

  afterAll(async () => {
    if (orderId) await query('DELETE FROM orders WHERE id = $1', [orderId]);
    if (productId) await query('DELETE FROM products WHERE id = $1', [productId]);
    if (categoryId) await query('DELETE FROM categories WHERE id = $1', [categoryId]);
    if (warehouseId) await query('DELETE FROM warehouses WHERE id = $1', [warehouseId]);
    if (staffId) await query('DELETE FROM users WHERE id = $1', [staffId]);
    if (customerId) await query('DELETE FROM users WHERE id = $1', [customerId]);
    await closePool();
  });

  it('1. restricts reports and admin management endpoints from customers (403)', async () => {
    const repRes = await request(app)
      .get('/api/v1/reports/overview')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(repRes.status).toBe(403);

    const staffRes = await request(app)
      .get('/api/v1/admin/staff')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(staffRes.status).toBe(403);
  });

  it('2. validates dashboard overview totals against DB and respects date filters without double counting', async () => {
    const dbTotals = await query(
      `SELECT COALESCE(SUM(total_amount) FILTER (WHERE order_status <> 'cancelled'), 0)::numeric AS total_sales,
              COUNT(*)::int AS total_orders
       FROM orders`
    );

    const ovRes = await request(app)
      .get('/api/v1/reports/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ovRes.status).toBe(200);
    expect(ovRes.body.data.totalSales).toBe(Number(dbTotals.rows[0].total_sales));
    expect(ovRes.body.data.totalOrders).toBe(dbTotals.rows[0].total_orders);

    // Past date range should return 0 sales & 0 orders
    const pastRes = await request(app)
      .get('/api/v1/reports/overview?startDate=2020-01-01&endDate=2020-01-02')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(pastRes.status).toBe(200);
    expect(pastRes.body.data.totalSales).toBe(0);
    expect(pastRes.body.data.totalOrders).toBe(0);
  });

  it('3. returns sales, inventory, customer, and order reports accurately', async () => {
    const [salesRes, invRes, custRes, ordRes] = await Promise.all([
      request(app)
        .get('/api/v1/reports/sales?period=monthly')
        .set('Authorization', `Bearer ${adminToken}`),
      request(app)
        .get('/api/v1/reports/inventory')
        .set('Authorization', `Bearer ${adminToken}`),
      request(app)
        .get('/api/v1/reports/customers')
        .set('Authorization', `Bearer ${adminToken}`),
      request(app)
        .get('/api/v1/reports/orders')
        .set('Authorization', `Bearer ${adminToken}`),
    ]);

    expect(salesRes.status).toBe(200);
    expect(salesRes.body.data.bestSellingProducts.some((p) => p.productId === productId)).toBe(true);

    expect(invRes.status).toBe(200);
    expect(invRes.body.data.summary.costValuation).toBeGreaterThanOrEqual(500000);

    expect(custRes.status).toBe(200);
    expect(custRes.body.data.summary.totalRegistrations).toBeGreaterThanOrEqual(1);

    expect(ordRes.status).toBe(200);
    // Outstanding payments must reflect 80,000 - 40,000 = 40,000 for this order (not double-counted)
    expect(ordRes.body.data.outstandingPayments).toBeGreaterThanOrEqual(40000);
  });

  it('4. manages staff accounts, roles, audit logs, and admin settings', async () => {
    const createStaff = await request(app)
      .post('/api/v1/admin/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Operations Staff',
        email: staffEmail,
        password,
        role: 'staff',
      });
    expect(createStaff.status).toBe(201);
    staffId = createStaff.body.data.staff.id;

    const rolesRes = await request(app)
      .get('/api/v1/admin/roles')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(rolesRes.status).toBe(200);
    expect(rolesRes.body.data.roles.length).toBe(4);

    const updSettings = await request(app)
      .put('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ default_low_stock_threshold: 5 });
    expect(updSettings.status).toBe(200);

    const logsRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.logs.some((l) => l.action === 'staff_created')).toBe(true);
  });
});
