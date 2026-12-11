import request from 'supertest';
import app from '../src/app.js';
import { closePool, query } from '../src/database/pool.js';

const suffix = Date.now();
const customerEmail = `prod_cust_${suffix}@example.com`;
const customerPassword = 'Password123!';

// Minimal valid 1x1 PNG buffer
const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

describe('Phase 3 — Categories, Products, Variants & Images', () => {
  let adminToken = '';
  let customerToken = '';
  let parentCategoryId = null;
  let subCategoryId = null;
  let productId = null;
  let variantId = null;
  let uploadedImageId = null;

  beforeAll(async () => {
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.accessToken;

    const custReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Catalog Tester',
      email: customerEmail,
      password: customerPassword,
    });
    expect(custReg.status).toBe(201);
    customerToken = custReg.body.data.accessToken;
  });

  afterAll(async () => {
    if (productId) {
      await query('DELETE FROM products WHERE id = $1', [productId]);
    }
    if (subCategoryId) {
      await query('DELETE FROM categories WHERE id = $1', [subCategoryId]);
    }
    if (parentCategoryId) {
      await query('DELETE FROM categories WHERE id = $1', [parentCategoryId]);
    }
    await query('DELETE FROM users WHERE email = $1', [customerEmail]);
    await closePool();
  });

  it('1. prevents customer from creating categories or products (403)', async () => {
    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: `Unauthorized Cat ${suffix}` });
    expect(catRes.status).toBe(403);

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ categoryId: 1, name: 'Unauthorized Sofa' });
    expect(prodRes.status).toBe(403);
  });

  it('2. supports Category CRUD with parent and subcategory', async () => {
    const createParent = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Living Room ${suffix}`,
        description: 'Solid wood living room furniture',
        isActive: true,
      });
    expect(createParent.status).toBe(201);
    parentCategoryId = createParent.body.data.category.id;

    const createSub = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Wooden Sofa ${suffix}`,
        parentId: parentCategoryId,
        description: 'Handcrafted wooden sofas',
        isActive: true,
      });
    expect(createSub.status).toBe(201);
    subCategoryId = createSub.body.data.category.id;
    expect(createSub.body.data.category.parentId).toBe(parentCategoryId);

    const updateSub = await request(app)
      .put(`/api/v1/categories/${subCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Updated sofa description' });
    expect(updateSub.status).toBe(200);
    expect(updateSub.body.data.category.description).toBe('Updated sofa description');

    const listRes = await request(app).get('/api/v1/categories');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.categories.some((c) => c.id === subCategoryId)).toBe(true);
  });

  it('3. supports Product CRUD with initial variants and enforces SKU uniqueness', async () => {
    const sku1 = `SW-SOF-${suffix}-1`;
    const sku2 = `SW-SOF-${suffix}-2`;

    const createRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId: subCategoryId,
        name: `Sagarmatha Wooden Sofa ${suffix}`,
        description: 'Three-seater solid oak and walnut sofa',
        brand: 'Swastik Interior',
        material: 'Natural Oak',
        productType: 'standard',
        isActive: true,
        variants: [
          {
            sku: sku1,
            variantName: 'Three-seater, Natural Oak',
            size: '220 x 90 x 80 cm',
            color: 'Natural Oak',
            material: 'Natural Oak',
            retailPrice: 85000,
            costPrice: 55000,
            weightKg: 62,
          },
          {
            sku: sku2,
            variantName: 'Two-seater, Walnut',
            size: '165 x 90 x 80 cm',
            color: 'Dark Walnut',
            material: 'American Walnut',
            retailPrice: 68000,
            costPrice: 44000,
            weightKg: 48,
          },
        ],
      });

    expect(createRes.status).toBe(201);
    productId = createRes.body.data.product.id;
    expect(createRes.body.data.product.variants).toHaveLength(2);
    variantId = createRes.body.data.product.variants[0].id;

    // Duplicate SKU must return 409
    const dupSkuRes = await request(app)
      .post(`/api/v1/products/${productId}/variants`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: sku1,
        variantName: 'Duplicate SKU Variant',
        retailPrice: 70000,
      });
    expect(dupSkuRes.status).toBe(409);

    // Update product
    const updProd = await request(app)
      .put(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ productType: 'made_to_order' });
    expect(updProd.status).toBe(200);
    expect(updProd.body.data.product.productType).toBe('made_to_order');
  });

  it('4. supports Variant CRUD (get, create, update, delete)', async () => {
    const extraSku = `SW-SOF-${suffix}-3`;
    const createVar = await request(app)
      .post(`/api/v1/products/${productId}/variants`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: extraSku,
        variantName: 'Three-seater, Walnut',
        color: 'Dark Walnut',
        material: 'American Walnut',
        retailPrice: 92000,
      });
    expect(createVar.status).toBe(201);
    const createdVarId = createVar.body.data.variant.id;

    const updVar = await request(app)
      .put(`/api/v1/variants/${createdVarId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ retailPrice: 94000 });
    expect(updVar.status).toBe(200);
    expect(updVar.body.data.variant.retailPrice).toBe(94000);

    const listVars = await request(app).get(`/api/v1/products/${productId}/variants`);
    expect(listVars.status).toBe(200);
    expect(listVars.body.data.variants).toHaveLength(3);

    const delVar = await request(app)
      .delete(`/api/v1/variants/${createdVarId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delVar.status).toBe(200);
  });

  it('5. validates image file types and supports image upload, primary update, and deletion', async () => {
    // Reject non-image file
    const badFileRes = await request(app)
      .post(`/api/v1/products/${productId}/images`)
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('images', Buffer.from('not an image'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      });
    expect(badFileRes.status).toBe(400);

    // Accept valid PNG image
    const goodFileRes = await request(app)
      .post(`/api/v1/products/${productId}/images`)
      .set('Authorization', `Bearer ${adminToken}`)
      .field('variantId', String(variantId))
      .field('isPrimary', 'true')
      .attach('images', TINY_PNG_BUFFER, {
        filename: 'sofa.png',
        contentType: 'image/png',
      });
    expect(goodFileRes.status).toBe(201);
    expect(goodFileRes.body.data.images).toHaveLength(1);
    uploadedImageId = goodFileRes.body.data.images[0].id;
    expect(goodFileRes.body.data.images[0].isPrimary).toBe(true);

    // Delete image
    const delImgRes = await request(app)
      .delete(`/api/v1/products/${productId}/images/${uploadedImageId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delImgRes.status).toBe(200);
  });

  it('6. supports search, category, price, material filtering, sorting, and pagination', async () => {
    const res = await request(app).get('/api/v1/products').query({
      search: `Sagarmatha Wooden Sofa ${suffix}`,
      categoryId: parentCategoryId,
      minPrice: 60000,
      maxPrice: 90000,
      material: 'Oak',
      sort: 'price_asc',
      page: 1,
      limit: 10,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.products.length).toBe(1);
    expect(res.body.data.products[0].id).toBe(productId);
    expect(res.body.data.pagination.total).toBe(1);
  });

  it('7. deletes product and categories cleanly', async () => {
    const delProd = await request(app)
      .delete(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delProd.status).toBe(200);
    productId = null;

    const delSub = await request(app)
      .delete(`/api/v1/categories/${subCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delSub.status).toBe(200);
    subCategoryId = null;

    const delParent = await request(app)
      .delete(`/api/v1/categories/${parentCategoryId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delParent.status).toBe(200);
    parentCategoryId = null;
  });
});
