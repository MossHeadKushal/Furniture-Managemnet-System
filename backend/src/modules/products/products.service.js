import { query, withTransaction } from '../../database/pool.js';
import { storageProvider } from '../../services/storage/storageProvider.js';
import { AppError } from '../../utils/AppError.js';
import { slugify } from '../../utils/slugify.js';

const formatVariant = (row) => ({
  id: row.id,
  productId: row.product_id,
  sku: row.sku,
  variantName: row.variant_name,
  size: row.size,
  color: row.color,
  material: row.material,
  retailPrice: Number(row.retail_price),
  costPrice: row.cost_price !== null ? Number(row.cost_price) : null,
  weightKg: row.weight_kg !== null ? Number(row.weight_kg) : null,
  isActive: row.is_active,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const formatImage = (row) => ({
  id: row.id,
  productId: row.product_id,
  variantId: row.variant_id,
  url: row.url,
  altText: row.alt_text,
  isPrimary: row.is_primary,
  displayOrder: row.display_order,
  createdAt: row.created_at,
});

const formatProductSummary = (row) => ({
  id: row.id,
  categoryId: row.category_id,
  categoryName: row.category_name,
  categorySlug: row.category_slug,
  name: row.name,
  slug: row.slug,
  description: row.description,
  brand: row.brand,
  material: row.material,
  productType: row.product_type,
  isActive: row.is_active,
  minPrice: row.min_price !== null ? Number(row.min_price) : null,
  maxPrice: row.max_price !== null ? Number(row.max_price) : null,
  variantCount: Number(row.variant_count || 0),
  primaryImage: row.primary_image || null,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const listProducts = async (filters = {}) => {
  const page = Math.max(1, Number.parseInt(filters.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(filters.limit, 10) || 12));
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];

  if (filters.isActive === 'false') {
    conditions.push('p.is_active = FALSE');
  } else if (filters.isActive !== 'all') {
    conditions.push('p.is_active = TRUE');
  }

  if (filters.categoryId) {
    const catId = Number.parseInt(filters.categoryId, 10);
    if (!Number.isNaN(catId)) {
      params.push(catId);
      conditions.push(`(p.category_id = $${params.length} OR c.parent_id = $${params.length})`);
    }
  } else if (filters.categorySlug) {
    const slugs = String(filters.categorySlug)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (slugs.length === 1) {
      params.push(slugs[0]);
      conditions.push(
        `(c.slug = $${params.length} OR EXISTS (SELECT 1 FROM categories pc WHERE pc.id = c.parent_id AND pc.slug = $${params.length}))`
      );
    } else if (slugs.length > 1) {
      params.push(slugs);
      conditions.push(
        `(c.slug = ANY($${params.length}::text[]) OR EXISTS (SELECT 1 FROM categories pc WHERE pc.id = c.parent_id AND pc.slug = ANY($${params.length}::text[])))`
      );
    }
  }

  if (filters.productType && ['standard', 'made_to_order'].includes(filters.productType)) {
    params.push(filters.productType);
    conditions.push(`p.product_type = $${params.length}`);
  }

  if (filters.material) {
    params.push(`%${filters.material}%`);
    conditions.push(
      `(p.material ILIKE $${params.length} OR EXISTS (SELECT 1 FROM product_variants pv_m WHERE pv_m.product_id = p.id AND pv_m.material ILIKE $${params.length}))`
    );
  }

  if (filters.search) {
    params.push(`%${filters.search}%`);
    conditions.push(
      `(p.name ILIKE $${params.length}
        OR p.description ILIKE $${params.length}
        OR p.material ILIKE $${params.length}
        OR p.brand ILIKE $${params.length}
        OR EXISTS (SELECT 1 FROM product_variants pv_s WHERE pv_s.product_id = p.id AND (pv_s.sku ILIKE $${params.length} OR pv_s.variant_name ILIKE $${params.length})))`
    );
  }

  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    const minP = Number(filters.minPrice);
    if (!Number.isNaN(minP)) {
      params.push(minP);
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants pv_min WHERE pv_min.product_id = p.id AND pv_min.is_active = TRUE AND pv_min.retail_price >= $${params.length})`
      );
    }
  }

  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    const maxP = Number(filters.maxPrice);
    if (!Number.isNaN(maxP)) {
      params.push(maxP);
      conditions.push(
        `EXISTS (SELECT 1 FROM product_variants pv_max WHERE pv_max.product_id = p.id AND pv_max.is_active = TRUE AND pv_max.retail_price <= $${params.length})`
      );
    }
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sortMap = {
    newest: 'p.created_at DESC',
    price_asc: 'min_price ASC NULLS LAST, p.created_at DESC',
    price_desc: 'min_price DESC NULLS LAST, p.created_at DESC',
    name_asc: 'p.name ASC',
    name_desc: 'p.name DESC',
  };
  const orderBy = sortMap[filters.sort] || sortMap.newest;

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM products p
     JOIN categories c ON c.id = p.category_id
     ${whereSql}`,
    params
  );
  const total = countRes.rows[0].total;

  params.push(limit, offset);
  const listRes = await query(
    `SELECT p.*,
            c.name AS category_name,
            c.slug AS category_slug,
            MIN(pv.retail_price) FILTER (WHERE pv.is_active = TRUE) AS min_price,
            MAX(pv.retail_price) FILTER (WHERE pv.is_active = TRUE) AS max_price,
            COUNT(DISTINCT pv.id)::int AS variant_count,
            (
              SELECT pi.url
              FROM product_images pi
              WHERE pi.product_id = p.id
              ORDER BY pi.is_primary DESC, pi.display_order ASC, pi.id ASC
              LIMIT 1
            ) AS primary_image
     FROM products p
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN product_variants pv ON pv.product_id = p.id
     ${whereSql}
     GROUP BY p.id, c.name, c.slug
     ORDER BY ${orderBy}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    products: listRes.rows.map(formatProductSummary),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getProductByIdOrSlug = async (identifier) => {
  const isNumeric = /^\d+$/.test(String(identifier));

  const productRes = await query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE ${isNumeric ? 'p.id = $1' : 'p.slug = $1'}
     LIMIT 1`,
    [isNumeric ? Number.parseInt(identifier, 10) : identifier]
  );

  if (productRes.rowCount === 0) {
    throw new AppError('Product not found', 404);
  }

  const p = productRes.rows[0];

  const [variantsRes, imagesRes] = await Promise.all([
    query(
      'SELECT * FROM product_variants WHERE product_id = $1 ORDER BY id ASC',
      [p.id]
    ),
    query(
      'SELECT * FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, display_order ASC, id ASC',
      [p.id]
    ),
  ]);

  return {
    id: p.id,
    categoryId: p.category_id,
    categoryName: p.category_name,
    categorySlug: p.category_slug,
    name: p.name,
    slug: p.slug,
    description: p.description,
    brand: p.brand,
    material: p.material,
    productType: p.product_type,
    isActive: p.is_active,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
    variants: variantsRes.rows.map(formatVariant),
    images: imagesRes.rows.map(formatImage),
  };
};

export const createProduct = async (payload) => {
  const slug = slugify(payload.slug || payload.name);
  if (!slug) {
    throw new AppError('Valid product name or slug is required', 400);
  }

  const catCheck = await query('SELECT id FROM categories WHERE id = $1 LIMIT 1', [
    payload.categoryId,
  ]);
  if (catCheck.rowCount === 0) {
    throw new AppError('Category not found', 404);
  }

  const dupSlug = await query('SELECT id FROM products WHERE slug = $1 LIMIT 1', [slug]);
  if (dupSlug.rowCount > 0) {
    throw new AppError('A product with this slug already exists', 409);
  }

  const createdId = await withTransaction(async (client) => {
    const prodRes = await client.query(
      `INSERT INTO products (category_id, name, slug, description, brand, material, product_type, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        payload.categoryId,
        payload.name,
        slug,
        payload.description ?? null,
        payload.brand || 'Swastik Interior',
        payload.material ?? null,
        payload.productType || 'standard',
        payload.isActive ?? true,
      ]
    );
    const productId = prodRes.rows[0].id;

    if (Array.isArray(payload.variants) && payload.variants.length > 0) {
      for (const v of payload.variants) {
        const skuCheck = await client.query(
          'SELECT id FROM product_variants WHERE LOWER(sku) = LOWER($1) LIMIT 1',
          [v.sku]
        );
        if (skuCheck.rowCount > 0) {
          throw new AppError(`SKU "${v.sku}" is already in use`, 409);
        }

        await client.query(
          `INSERT INTO product_variants (
             product_id, sku, variant_name, size, color, material,
             retail_price, cost_price, weight_kg, is_active
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            productId,
            v.sku.trim(),
            v.variantName,
            v.size ?? null,
            v.color ?? null,
            v.material ?? null,
            v.retailPrice,
            v.costPrice ?? null,
            v.weightKg ?? null,
            v.isActive ?? true,
          ]
        );
      }
    }

    return productId;
  });

  return getProductByIdOrSlug(createdId);
};

export const updateProduct = async (id, payload) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid product ID', 400);
  }

  const existingRes = await query('SELECT * FROM products WHERE id = $1 LIMIT 1', [numericId]);
  if (existingRes.rowCount === 0) {
    throw new AppError('Product not found', 404);
  }
  const existing = existingRes.rows[0];

  if (payload.categoryId) {
    const catCheck = await query('SELECT id FROM categories WHERE id = $1 LIMIT 1', [
      payload.categoryId,
    ]);
    if (catCheck.rowCount === 0) {
      throw new AppError('Category not found', 404);
    }
  }

  const nextName = payload.name ?? existing.name;
  const nextSlug = payload.slug
    ? slugify(payload.slug)
    : payload.name
      ? slugify(payload.name)
      : existing.slug;

  if (nextSlug !== existing.slug) {
    const dup = await query('SELECT id FROM products WHERE slug = $1 AND id <> $2 LIMIT 1', [
      nextSlug,
      numericId,
    ]);
    if (dup.rowCount > 0) {
      throw new AppError('Another product with this slug already exists', 409);
    }
  }

  await query(
    `UPDATE products
     SET category_id = $1,
         name = $2,
         slug = $3,
         description = $4,
         brand = $5,
         material = $6,
         product_type = $7,
         is_active = $8,
         updated_at = NOW()
     WHERE id = $9`,
    [
      payload.categoryId ?? existing.category_id,
      nextName,
      nextSlug,
      payload.description !== undefined ? payload.description : existing.description,
      payload.brand ?? existing.brand,
      payload.material !== undefined ? payload.material : existing.material,
      payload.productType ?? existing.product_type,
      payload.isActive !== undefined ? payload.isActive : existing.is_active,
      numericId,
    ]
  );

  return getProductByIdOrSlug(numericId);
};

export const deleteProduct = async (id) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid product ID', 400);
  }

  const imagesRes = await query('SELECT storage_key FROM product_images WHERE product_id = $1', [
    numericId,
  ]);

  const delRes = await query('DELETE FROM products WHERE id = $1 RETURNING id', [numericId]);
  if (delRes.rowCount === 0) {
    throw new AppError('Product not found', 404);
  }

  for (const img of imagesRes.rows) {
    await storageProvider.delete(img.storage_key);
  }
};

export const listProductVariants = async (productId) => {
  const numericId = Number.parseInt(productId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid product ID', 400);
  }

  const prodCheck = await query('SELECT id FROM products WHERE id = $1 LIMIT 1', [numericId]);
  if (prodCheck.rowCount === 0) {
    throw new AppError('Product not found', 404);
  }

  const res = await query('SELECT * FROM product_variants WHERE product_id = $1 ORDER BY id ASC', [
    numericId,
  ]);
  return res.rows.map(formatVariant);
};

export const createVariant = async (productId, payload) => {
  const numericId = Number.parseInt(productId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid product ID', 400);
  }

  const prodCheck = await query('SELECT id FROM products WHERE id = $1 LIMIT 1', [numericId]);
  if (prodCheck.rowCount === 0) {
    throw new AppError('Product not found', 404);
  }

  const skuCheck = await query(
    'SELECT id FROM product_variants WHERE LOWER(sku) = LOWER($1) LIMIT 1',
    [payload.sku]
  );
  if (skuCheck.rowCount > 0) {
    throw new AppError(`SKU "${payload.sku}" is already in use`, 409);
  }

  const res = await query(
    `INSERT INTO product_variants (
       product_id, sku, variant_name, size, color, material,
       retail_price, cost_price, weight_kg, is_active
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [
      numericId,
      payload.sku.trim(),
      payload.variantName,
      payload.size ?? null,
      payload.color ?? null,
      payload.material ?? null,
      payload.retailPrice,
      payload.costPrice ?? null,
      payload.weightKg ?? null,
      payload.isActive ?? true,
    ]
  );

  return formatVariant(res.rows[0]);
};

export const updateVariant = async (variantId, payload) => {
  const numericId = Number.parseInt(variantId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid variant ID', 400);
  }

  const existingRes = await query('SELECT * FROM product_variants WHERE id = $1 LIMIT 1', [
    numericId,
  ]);
  if (existingRes.rowCount === 0) {
    throw new AppError('Variant not found', 404);
  }
  const existing = existingRes.rows[0];

  const nextSku = payload.sku ? payload.sku.trim() : existing.sku;
  if (nextSku.toLowerCase() !== existing.sku.toLowerCase()) {
    const skuCheck = await query(
      'SELECT id FROM product_variants WHERE LOWER(sku) = LOWER($1) AND id <> $2 LIMIT 1',
      [nextSku, numericId]
    );
    if (skuCheck.rowCount > 0) {
      throw new AppError(`SKU "${nextSku}" is already in use`, 409);
    }
  }

  const res = await query(
    `UPDATE product_variants
     SET sku = $1,
         variant_name = $2,
         size = $3,
         color = $4,
         material = $5,
         retail_price = $6,
         cost_price = $7,
         weight_kg = $8,
         is_active = $9,
         updated_at = NOW()
     WHERE id = $10
     RETURNING *`,
    [
      nextSku,
      payload.variantName ?? existing.variant_name,
      payload.size !== undefined ? payload.size : existing.size,
      payload.color !== undefined ? payload.color : existing.color,
      payload.material !== undefined ? payload.material : existing.material,
      payload.retailPrice ?? existing.retail_price,
      payload.costPrice !== undefined ? payload.costPrice : existing.cost_price,
      payload.weightKg !== undefined ? payload.weightKg : existing.weight_kg,
      payload.isActive !== undefined ? payload.isActive : existing.is_active,
      numericId,
    ]
  );

  return formatVariant(res.rows[0]);
};

export const deleteVariant = async (variantId) => {
  const numericId = Number.parseInt(variantId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid variant ID', 400);
  }

  const res = await query('DELETE FROM product_variants WHERE id = $1 RETURNING id', [numericId]);
  if (res.rowCount === 0) {
    throw new AppError('Variant not found', 404);
  }
};

export const addProductImages = async (productId, files, { variantId, altText, isPrimary } = {}) => {
  const numericId = Number.parseInt(productId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid product ID', 400);
  }

  if (!files || files.length === 0) {
    throw new AppError('At least one image file is required', 400);
  }

  const prodCheck = await query('SELECT id FROM products WHERE id = $1 LIMIT 1', [numericId]);
  if (prodCheck.rowCount === 0) {
    throw new AppError('Product not found', 404);
  }

  let parsedVariantId = null;
  if (variantId) {
    parsedVariantId = Number.parseInt(variantId, 10);
    const vCheck = await query(
      'SELECT id FROM product_variants WHERE id = $1 AND product_id = $2 LIMIT 1',
      [parsedVariantId, numericId]
    );
    if (vCheck.rowCount === 0) {
      throw new AppError('Variant not found for this product', 404);
    }
  }

  const existingCountRes = await query(
    'SELECT COUNT(*)::int AS cnt, COALESCE(MAX(display_order), -1)::int AS max_order FROM product_images WHERE product_id = $1',
    [numericId]
  );
  const existingCount = existingCountRes.rows[0].cnt;
  let nextOrder = existingCountRes.rows[0].max_order + 1;

  const shouldSetPrimary = isPrimary === true || isPrimary === 'true' || existingCount === 0;
  if (shouldSetPrimary) {
    await query('UPDATE product_images SET is_primary = FALSE WHERE product_id = $1', [numericId]);
  }

  const inserted = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const stored = await storageProvider.save({
      buffer: file.buffer,
      originalName: file.originalname,
      folder: `products/${numericId}`,
    });

    const isImgPrimary = shouldSetPrimary && i === 0;
    const res = await query(
      `INSERT INTO product_images (product_id, variant_id, storage_key, url, alt_text, is_primary, display_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        numericId,
        parsedVariantId,
        stored.storageKey,
        stored.url,
        altText || file.originalname,
        isImgPrimary,
        nextOrder++,
      ]
    );
    inserted.push(formatImage(res.rows[0]));
  }

  return inserted;
};

export const updateProductImage = async (productId, imageId, payload) => {
  const numericProductId = Number.parseInt(productId, 10);
  const numericImageId = Number.parseInt(imageId, 10);
  if (Number.isNaN(numericProductId) || Number.isNaN(numericImageId)) {
    throw new AppError('Invalid product or image ID', 400);
  }

  const existingRes = await query(
    'SELECT * FROM product_images WHERE id = $1 AND product_id = $2 LIMIT 1',
    [numericImageId, numericProductId]
  );
  if (existingRes.rowCount === 0) {
    throw new AppError('Product image not found', 404);
  }
  const existing = existingRes.rows[0];

  return withTransaction(async (client) => {
    if (payload.isPrimary === true) {
      await client.query('UPDATE product_images SET is_primary = FALSE WHERE product_id = $1', [
        numericProductId,
      ]);
    }

    const res = await client.query(
      `UPDATE product_images
       SET is_primary = $1,
           display_order = $2,
           variant_id = $3,
           alt_text = $4
       WHERE id = $5
       RETURNING *`,
      [
        payload.isPrimary !== undefined ? payload.isPrimary : existing.is_primary,
        payload.displayOrder !== undefined ? payload.displayOrder : existing.display_order,
        payload.variantId !== undefined ? payload.variantId : existing.variant_id,
        payload.altText !== undefined ? payload.altText : existing.alt_text,
        numericImageId,
      ]
    );

    return formatImage(res.rows[0]);
  });
};

export const deleteProductImage = async (productId, imageId) => {
  const numericProductId = Number.parseInt(productId, 10);
  const numericImageId = Number.parseInt(imageId, 10);
  if (Number.isNaN(numericProductId) || Number.isNaN(numericImageId)) {
    throw new AppError('Invalid product or image ID', 400);
  }

  const res = await query(
    'DELETE FROM product_images WHERE id = $1 AND product_id = $2 RETURNING storage_key, is_primary',
    [numericImageId, numericProductId]
  );
  if (res.rowCount === 0) {
    throw new AppError('Product image not found', 404);
  }

  const deleted = res.rows[0];
  await storageProvider.delete(deleted.storage_key);

  if (deleted.is_primary) {
    await query(
      `UPDATE product_images
       SET is_primary = TRUE
       WHERE id = (
         SELECT id FROM product_images
         WHERE product_id = $1
         ORDER BY display_order ASC, id ASC
         LIMIT 1
       )`,
      [numericProductId]
    );
  }
};
