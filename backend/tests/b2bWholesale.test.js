import request from 'supertest';
import app from '../src/app.js';
import { closePool, query } from '../src/database/pool.js';

const suffix = Date.now();
const pendingEmail = `b2b_pend_${suffix}@example.com`;
const approvedEmail = `b2b_appr_${suffix}@example.com`;
const password = 'Password123!';

describe('Phase 6 — B2B Wholesale Portal, Quotations & Credit Management', () => {
  let adminToken = '';
  let pendingToken = '';
  let approvedToken = '';
  let approvedUserId = null;
  let approvedBizId = null;
  let categoryId = null;
  let productId = null;
  let variantId = null;
  let warehouseId = null;
  let quotationId = null;
  const createdOrderIds = [];

  beforeAll(async () => {
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    adminToken = adminLogin.body.data.accessToken;

    // Pending business
    const pendReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Pending B2B User',
      email: pendingEmail,
      password,
    });
    pendingToken = pendReg.body.data.accessToken;
    await request(app)
      .post('/api/v1/business/register')
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({
        businessName: `Pending B2B ${suffix}`,
        registrationNumber: `B2B-PEND-REG-${suffix}`,
        panNumber: `B2B-PEND-PAN-${suffix}`,
        businessAddress: 'Kathmandu',
        contactName: 'Pending Contact',
        phone: '9800001111',
        email: pendingEmail,
      });

    // Approved business
    const apprReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Approved B2B User',
      email: approvedEmail,
      password,
    });
    approvedToken = apprReg.body.data.accessToken;
    approvedUserId = apprReg.body.data.user.id;
    const bizReg = await request(app)
      .post('/api/v1/business/register')
      .set('Authorization', `Bearer ${approvedToken}`)
      .send({
        businessName: `Approved B2B ${suffix}`,
        registrationNumber: `B2B-APPR-REG-${suffix}`,
        panNumber: `B2B-APPR-PAN-${suffix}`,
        businessAddress: 'Patan, Lalitpur',
        contactName: 'Approved Contact',
        phone: '9800002222',
        email: approvedEmail,
      });
    approvedBizId = bizReg.body.data.business.id;
    await request(app)
      .patch(`/api/v1/admin/business/${approvedBizId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });

    // Warehouse + Category + Product + Variant + Stock
    const whRes = await request(app)
      .post('/api/v1/warehouses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `B2B WH ${suffix}`,
        code: `B2B-WH-${suffix}`,
        address: 'Balaju',
        city: 'Kathmandu',
      });
    warehouseId = whRes.body.data.warehouse.id;

    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `B2B Cat ${suffix}` });
    categoryId = catRes.body.data.category.id;

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId,
        name: `B2B Dining Chair ${suffix}`,
        variants: [
          {
            sku: `B2B-SKU-${suffix}`,
            variantName: 'Walnut Bulk',
            retailPrice: 20000,
          },
        ],
      });
    productId = prodRes.body.data.product.id;
    variantId = prodRes.body.data.product.variants[0].id;

    // 50 units in stock
    await request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId,
        movementType: 'purchase',
        quantity: 50,
        reason: 'B2B test stock',
        referenceType: 'test_seed',
        referenceId: `B2B-SEED-${suffix}`,
      });

    // Wholesale tier: 5+ -> 16,000, and negotiated: 10+ -> 14,000
    await request(app)
      .post('/api/v1/pricing')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ variantId, ruleType: 'wholesale_tier', minQty: 5, unitPrice: 16000 });

    await request(app)
      .post('/api/v1/pricing')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        ruleType: 'business_specific',
        businessProfileId: approvedBizId,
        minQty: 10,
        unitPrice: 14000,
      });
  });

  afterAll(async () => {
    for (const oid of createdOrderIds) {
      await query('DELETE FROM orders WHERE id = $1', [oid]);
    }
    if (quotationId) await query('DELETE FROM quotations WHERE id = $1', [quotationId]);
    if (productId) await query('DELETE FROM products WHERE id = $1', [productId]);
    if (categoryId) await query('DELETE FROM categories WHERE id = $1', [categoryId]);
    if (warehouseId) await query('DELETE FROM warehouses WHERE id = $1', [warehouseId]);
    await query('DELETE FROM users WHERE email = ANY($1::text[])', [[pendingEmail, approvedEmail]]);
    await closePool();
  });

  it('1. blocks pending business from B2B dashboard, catalog, and quotations (403)', async () => {
    const dashRes = await request(app)
      .get('/api/v1/b2b/dashboard')
      .set('Authorization', `Bearer ${pendingToken}`);
    expect(dashRes.status).toBe(403);

    const catRes = await request(app)
      .get('/api/v1/b2b/catalog')
      .set('Authorization', `Bearer ${pendingToken}`);
    expect(catRes.status).toBe(403);

    const qtRes = await request(app)
      .get('/api/v1/b2b/quotations')
      .set('Authorization', `Bearer ${pendingToken}`);
    expect(qtRes.status).toBe(403);
  });

  it('2. allows approved business to access B2B dashboard, wholesale catalog, and bulk cart pricing', async () => {
    const dashRes = await request(app)
      .get('/api/v1/b2b/dashboard')
      .set('Authorization', `Bearer ${approvedToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.businessProfile.approvalStatus).toBe('approved');

    const catRes = await request(app)
      .get('/api/v1/b2b/catalog')
      .set('Authorization', `Bearer ${approvedToken}`);
    expect(catRes.status).toBe(200);
    const item = catRes.body.data.items.find((i) => i.variantId === variantId);
    expect(item).toBeDefined();
    expect(item.wholesaleTiers.length).toBe(1);
    expect(item.businessSpecificRules.length).toBe(1);

    // Bulk cart with qty 10 -> negotiated price 14,000 * 10 = 140,000
    const cartRes = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${approvedToken}`)
      .send({ variantId, quantity: 10 });
    expect(cartRes.status).toBe(201);
    expect(cartRes.body.data.cart.items[0].unitPrice).toBe(14000);
    expect(cartRes.body.data.cart.summary.subtotalAmount).toBe(140000);

    // Clear cart after verifying bulk pricing
    await request(app).delete('/api/v1/cart').set('Authorization', `Bearer ${approvedToken}`);
  });

  it('3. executes complete quotation workflow and converts accepted quotation to order', async () => {
    // Business requests quotation for 5 units
    const reqQt = await request(app)
      .post('/api/v1/b2b/quotations')
      .set('Authorization', `Bearer ${approvedToken}`)
      .send({
        requirements: 'Need walnut finish for hotel lobby',
        items: [{ variantId, requestedQty: 5 }],
      });
    expect(reqQt.status).toBe(201);
    quotationId = reqQt.body.data.quotation.id;
    const qtItemId = reqQt.body.data.quotation.items[0].id;
    expect(reqQt.body.data.quotation.status).toBe('requested');

    // Admin sets quoted price 15,000/unit, discount 5,000, sends quotation (total = 70,000)
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const sendQt = await request(app)
      .patch(`/api/v1/admin/quotations/${quotationId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'sent',
        discountAmount: 5000,
        validUntil: futureDate,
        adminNotes: 'Special project rate',
        items: [{ id: qtItemId, quotedUnitPrice: 15000 }],
      });
    expect(sendQt.status).toBe(200);
    expect(sendQt.body.data.quotation.status).toBe('sent');
    expect(sendQt.body.data.quotation.totalAmount).toBe(70000);

    // Business accepts quotation
    const acceptQt = await request(app)
      .patch(`/api/v1/b2b/quotations/${quotationId}/respond`)
      .set('Authorization', `Bearer ${approvedToken}`)
      .send({ action: 'accept' });
    expect(acceptQt.status).toBe(200);
    expect(acceptQt.body.data.quotation.status).toBe('accepted');

    // Admin converts accepted quotation into order
    const convertRes = await request(app)
      .post(`/api/v1/admin/quotations/${quotationId}/convert`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ paymentMethod: 'bank_transfer', deliveryMethod: 'white_glove' });
    expect(convertRes.status).toBe(201);
    const convertedOrder = convertRes.body.data.order;
    createdOrderIds.push(convertedOrder.id);
    expect(convertedOrder.totalAmount).toBe(70000);
    expect(convertedOrder.orderType).toBe('b2b');

    // Inventory reserved (50 - 5 = 45 available)
    const invRes = await request(app).get(`/api/v1/inventory/${variantId}`);
    expect(invRes.body.data.inventory.availableQty).toBe(45);
  });

  it('4. enforces business credit limits, charges balance, and logs credit payments', async () => {
    // Enable credit with limit NPR 100,000
    const cfgRes = await request(app)
      .patch(`/api/v1/admin/business/${approvedBizId}/credit`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        action: 'configure',
        creditEnabled: true,
        creditLimit: 100000,
        notes: 'Approved Net-30 limit',
      });
    expect(cfgRes.status).toBe(200);
    expect(cfgRes.body.data.business.creditLimit).toBe(100000);

    // Add 5 units to cart -> 5 * 16,000 = 80,000 (within 100,000 limit)
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${approvedToken}`)
      .send({ variantId, quantity: 5 });

    const creditOrderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${approvedToken}`)
      .send({
        shippingAddress: {
          recipientName: 'Approved Contact',
          phone: '9800002222',
          city: 'Lalitpur',
          streetAddress: 'Patan',
        },
        deliveryMethod: 'white_glove',
        paymentMethod: 'credit',
      });
    expect(creditOrderRes.status).toBe(201);
    createdOrderIds.push(creditOrderRes.body.data.order.id);

    // Available credit is now 20,000. Trying to order 5 more units (80,000) on credit must fail (409)
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${approvedToken}`)
      .send({ variantId, quantity: 5 });

    const overLimitRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${approvedToken}`)
      .send({
        shippingAddress: {
          recipientName: 'Approved Contact',
          phone: '9800002222',
          city: 'Lalitpur',
          streetAddress: 'Patan',
        },
        deliveryMethod: 'white_glove',
        paymentMethod: 'credit',
      });
    expect(overLimitRes.status).toBe(409);

    // Record a payment of NPR 50,000
    const payRes = await request(app)
      .patch(`/api/v1/admin/business/${approvedBizId}/credit`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        action: 'payment',
        amount: 50000,
        reference: `CHQ-${suffix}`,
      });
    expect(payRes.status).toBe(200);
    expect(payRes.body.data.business.outstandingBalance).toBe(30000);
  });
});
