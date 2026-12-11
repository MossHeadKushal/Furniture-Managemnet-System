import request from 'supertest';
import app from '../src/app.js';
import { closePool, query } from '../src/database/pool.js';

const suffix = Date.now();
const customerEmail = `inv_cust_${suffix}@example.com`;
const bizEmail = `inv_biz_${suffix}@example.com`;
const pendingBizEmail = `inv_pend_${suffix}@example.com`;
const password = 'Password123!';

describe('Phase 4 — Warehouses, Inventory Concurrency & Pricing', () => {
  let adminToken = '';
  let customerToken = '';
  let approvedBizToken = '';
  let pendingBizToken = '';
  let approvedBizProfileId = null;
  let categoryId = null;
  let productId = null;
  let variantId = null;
  let warehouse1Id = null;
  let warehouse2Id = null;

  beforeAll(async () => {
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    adminToken = adminLogin.body.data.accessToken;

    const custReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Normal Customer',
      email: customerEmail,
      password,
    });
    customerToken = custReg.body.data.accessToken;

    // Pending business user
    const pendReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Pending Business',
      email: pendingBizEmail,
      password,
    });
    pendingBizToken = pendReg.body.data.accessToken;
    await request(app)
      .post('/api/v1/business/register')
      .set('Authorization', `Bearer ${pendingBizToken}`)
      .send({
        businessName: `Pending Co ${suffix}`,
        registrationNumber: `PEND-REG-${suffix}`,
        panNumber: `PEND-PAN-${suffix}`,
        businessAddress: 'Kathmandu',
        contactName: 'Pending Owner',
        phone: '9800000011',
        email: pendingBizEmail,
      });

    // Approved business user
    const bizReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Approved Business',
      email: bizEmail,
      password,
    });
    approvedBizToken = bizReg.body.data.accessToken;
    const bizCreate = await request(app)
      .post('/api/v1/business/register')
      .set('Authorization', `Bearer ${approvedBizToken}`)
      .send({
        businessName: `Approved Co ${suffix}`,
        registrationNumber: `APPR-REG-${suffix}`,
        panNumber: `APPR-PAN-${suffix}`,
        businessAddress: 'Lalitpur',
        contactName: 'Approved Owner',
        phone: '9800000022',
        email: bizEmail,
      });
    approvedBizProfileId = bizCreate.body.data.business.id;
    await request(app)
      .patch(`/api/v1/admin/business/${approvedBizProfileId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });

    // Create category + product + variant
    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Inv Cat ${suffix}` });
    categoryId = catRes.body.data.category.id;

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId,
        name: `Inv Table ${suffix}`,
        variants: [
          {
            sku: `INV-SKU-${suffix}`,
            variantName: 'Walnut Standard',
            retailPrice: 50000,
          },
        ],
      });
    productId = prodRes.body.data.product.id;
    variantId = prodRes.body.data.product.variants[0].id;
  });

  afterAll(async () => {
    if (productId) await query('DELETE FROM products WHERE id = $1', [productId]);
    if (categoryId) await query('DELETE FROM categories WHERE id = $1', [categoryId]);
    if (warehouse1Id) await query('DELETE FROM warehouses WHERE id = $1', [warehouse1Id]);
    if (warehouse2Id) await query('DELETE FROM warehouses WHERE id = $1', [warehouse2Id]);
    await query('DELETE FROM users WHERE email = ANY($1::text[])', [
      [customerEmail, bizEmail, pendingBizEmail],
    ]);
    await closePool();
  });

  it('1. manages warehouses (create, update, activate/deactivate)', async () => {
    const w1 = await request(app)
      .post('/api/v1/warehouses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Kathmandu Main ${suffix}`,
        code: `KTM-${suffix}`,
        address: 'Balaju Industrial Area',
        city: 'Kathmandu',
      });
    expect(w1.status).toBe(201);
    warehouse1Id = w1.body.data.warehouse.id;

    const w2 = await request(app)
      .post('/api/v1/warehouses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Pokhara Hub ${suffix}`,
        code: `PKR-${suffix}`,
        address: 'Lakeside Road',
        city: 'Pokhara',
      });
    expect(w2.status).toBe(201);
    warehouse2Id = w2.body.data.warehouse.id;

    const deactivate = await request(app)
      .put(`/api/v1/warehouses/${warehouse2Id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.warehouse.isActive).toBe(false);

    // Re-activate warehouse 2 for transfer test
    await request(app)
      .put(`/api/v1/warehouses/${warehouse2Id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });
  });

  it('2. handles purchase, reservation, release, and prevents negative or duplicate deductions', async () => {
    // Purchase 10 units into warehouse 1
    const purchase = await request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId: warehouse1Id,
        movementType: 'purchase',
        quantity: 10,
        reason: 'Initial supplier delivery',
        referenceType: 'purchase_order',
        referenceId: `PO-${suffix}`,
      });
    expect(purchase.status).toBe(200);
    expect(purchase.body.data.inventory.physical_qty).toBe(10);
    expect(purchase.body.data.inventory.available_qty).toBe(10);

    // Reserve 4 units
    const reserve = await request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId: warehouse1Id,
        movementType: 'reservation',
        quantity: 4,
        reason: 'Customer order hold',
        referenceType: 'order_reservation',
        referenceId: `ORD-RES-${suffix}`,
      });
    expect(reserve.status).toBe(200);
    expect(reserve.body.data.inventory.reserved_qty).toBe(4);
    expect(reserve.body.data.inventory.available_qty).toBe(6);

    // Duplicate reservation with same reference must fail (409)
    const dupReserve = await request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId: warehouse1Id,
        movementType: 'reservation',
        quantity: 1,
        reason: 'Duplicate reservation attempt',
        referenceType: 'order_reservation',
        referenceId: `ORD-RES-${suffix}`,
      });
    expect(dupReserve.status).toBe(409);

    // Release 4 units back to available
    const release = await request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId: warehouse1Id,
        movementType: 'release',
        quantity: 4,
        reason: 'Order cancelled',
        referenceType: 'order_cancel',
        referenceId: `ORD-RES-${suffix}`,
      });
    expect(release.status).toBe(200);
    expect(release.body.data.inventory.reserved_qty).toBe(0);
    expect(release.body.data.inventory.available_qty).toBe(10);
  });

  it('3. prevents overselling under concurrent stock deductions (SELECT FOR UPDATE)', async () => {
    // Available is 10. Two concurrent sales of 6 each -> one must succeed, one must fail (409).
    const req1 = request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId: warehouse1Id,
        movementType: 'sale',
        quantity: 6,
        reason: 'Concurrent sale A',
        referenceType: 'order_sale',
        referenceId: `CONC-A-${suffix}`,
      });

    const req2 = request(app)
      .post('/api/v1/inventory/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        warehouseId: warehouse1Id,
        movementType: 'sale',
        quantity: 6,
        reason: 'Concurrent sale B',
        referenceType: 'order_sale',
        referenceId: `CONC-B-${suffix}`,
      });

    const [res1, res2] = await Promise.all([req1, req2]);
    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const summary = await request(app).get(`/api/v1/inventory/${variantId}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data.inventory.availableQty).toBe(4);
  });

  it('4. transfers stock between warehouses and logs transfer_out & transfer_in', async () => {
    const transferRes = await request(app)
      .post('/api/v1/inventory/transfer')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        fromWarehouseId: warehouse1Id,
        toWarehouseId: warehouse2Id,
        quantity: 3,
        reason: 'Rebalance stock to Pokhara',
        referenceId: `TRF-${suffix}`,
      });

    expect(transferRes.status).toBe(200);
    expect(transferRes.body.data.fromInventory.physical_qty).toBe(1);
    expect(transferRes.body.data.toInventory.physical_qty).toBe(3);

    const movementsRes = await request(app)
      .get('/api/v1/inventory/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ variantId });
    expect(movementsRes.status).toBe(200);
    const types = movementsRes.body.data.movements.map((m) => m.movementType);
    expect(types).toContain('transfer_out');
    expect(types).toContain('transfer_in');
  });

  it('5. enforces pricing rules: retail for customers/pending businesses, wholesale & negotiated for approved businesses', async () => {
    // Create wholesale tier: 5+ units -> NPR 42,000
    const tierRes = await request(app)
      .post('/api/v1/pricing')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        ruleType: 'wholesale_tier',
        minQty: 5,
        unitPrice: 42000,
      });
    expect(tierRes.status).toBe(201);

    // Create business-specific negotiated price: 5+ units -> NPR 39,000
    const bizRuleRes = await request(app)
      .post('/api/v1/pricing')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        variantId,
        ruleType: 'business_specific',
        businessProfileId: approvedBizProfileId,
        minQty: 5,
        unitPrice: 39000,
      });
    expect(bizRuleRes.status).toBe(201);

    // Normal customer querying qty=5 gets retail 50,000 and no wholesaleTiers
    const custPrice = await request(app)
      .get(`/api/v1/pricing/${variantId}?qty=5`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custPrice.status).toBe(200);
    expect(custPrice.body.data.pricing.effectivePrice).toBe(50000);
    expect(custPrice.body.data.pricing.wholesaleTiers).toEqual([]);

    // Unapproved (pending) business querying qty=5 gets retail 50,000
    const pendPrice = await request(app)
      .get(`/api/v1/pricing/${variantId}?qty=5`)
      .set('Authorization', `Bearer ${pendingBizToken}`);
    expect(pendPrice.status).toBe(200);
    expect(pendPrice.body.data.pricing.isApprovedBusiness).toBe(false);
    expect(pendPrice.body.data.pricing.effectivePrice).toBe(50000);

    // Approved business querying qty=5 gets negotiated 39,000
    const apprPrice = await request(app)
      .get(`/api/v1/pricing/${variantId}?qty=5`)
      .set('Authorization', `Bearer ${approvedBizToken}`);
    expect(apprPrice.status).toBe(200);
    expect(apprPrice.body.data.pricing.isApprovedBusiness).toBe(true);
    expect(apprPrice.body.data.pricing.effectivePrice).toBe(39000);
    expect(apprPrice.body.data.pricing.priceSource).toBe('business_specific');
  });
});
