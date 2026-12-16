import { query } from '../../database/pool.js';
import { storageProvider } from '../../services/storage/storageProvider.js';
import { AppError } from '../../utils/AppError.js';
import { slugify } from '../../utils/slugify.js';

const formatCategory = (row) => ({
  id: row.id,
  parentId: row.parent_id,
  parentName: row.parent_name || null,
  name: row.name,
  slug: row.slug,
  description: row.description,
  imageUrl: row.image_url,
  isActive: row.is_active,
  displayOrder: row.display_order,
  productCount: Number(row.product_count || 0),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const listCategories = async ({ activeOnly = false } = {}) => {
  const whereClause = activeOnly ? 'WHERE c.is_active = TRUE' : '';

  const res = await query(
    `SELECT c.*,
            p.name AS parent_name,
            COUNT(pr.id)::int AS product_count
     FROM categories c
     LEFT JOIN categories p ON p.id = c.parent_id
     LEFT JOIN products pr ON pr.category_id = c.id AND pr.is_active = TRUE
     ${whereClause}
     GROUP BY c.id, p.name
     ORDER BY c.display_order ASC, c.name ASC`
  );

  return res.rows.map(formatCategory);
};

export const createCategory = async (payload) => {
  const slug = slugify(payload.slug || payload.name);
  if (!slug) {
    throw new AppError('Valid category name or slug is required', 400);
  }

  const dup = await query('SELECT id FROM categories WHERE slug = $1 LIMIT 1', [slug]);
  if (dup.rowCount > 0) {
    throw new AppError('A category with this slug already exists', 409);
  }

  if (payload.parentId) {
    const parentCheck = await query('SELECT id FROM categories WHERE id = $1 LIMIT 1', [
      payload.parentId,
    ]);
    if (parentCheck.rowCount === 0) {
      throw new AppError('Parent category not found', 404);
    }
  }

  const res = await query(
    `INSERT INTO categories (parent_id, name, slug, description, image_url, is_active, display_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      payload.parentId ?? null,
      payload.name,
      slug,
      payload.description ?? null,
      payload.imageUrl ?? null,
      payload.isActive ?? true,
      payload.displayOrder ?? 0,
    ]
  );

  return formatCategory(res.rows[0]);
};

export const updateCategory = async (id, payload) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid category ID', 400);
  }

  const existingRes = await query('SELECT * FROM categories WHERE id = $1 LIMIT 1', [numericId]);
  if (existingRes.rowCount === 0) {
    throw new AppError('Category not found', 404);
  }
  const existing = existingRes.rows[0];

  const nextName = payload.name ?? existing.name;
  const nextSlug = payload.slug ? slugify(payload.slug) : payload.name ? slugify(payload.name) : existing.slug;

  if (nextSlug !== existing.slug) {
    const dup = await query('SELECT id FROM categories WHERE slug = $1 AND id <> $2 LIMIT 1', [
      nextSlug,
      numericId,
    ]);
    if (dup.rowCount > 0) {
      throw new AppError('Another category with this slug already exists', 409);
    }
  }

  const nextParentId = payload.parentId !== undefined ? payload.parentId : existing.parent_id;
  if (nextParentId === numericId) {
    throw new AppError('Category cannot be its own parent', 400);
  }
  if (nextParentId) {
    const parentCheck = await query('SELECT id FROM categories WHERE id = $1 LIMIT 1', [
      nextParentId,
    ]);
    if (parentCheck.rowCount === 0) {
      throw new AppError('Parent category not found', 404);
    }
  }

  const res = await query(
    `UPDATE categories
     SET parent_id = $1,
         name = $2,
         slug = $3,
         description = $4,
         image_url = $5,
         is_active = $6,
         display_order = $7,
         updated_at = NOW()
     WHERE id = $8
     RETURNING *`,
    [
      nextParentId,
      nextName,
      nextSlug,
      payload.description !== undefined ? payload.description : existing.description,
      payload.imageUrl !== undefined ? payload.imageUrl : existing.image_url,
      payload.isActive !== undefined ? payload.isActive : existing.is_active,
      payload.displayOrder !== undefined ? payload.displayOrder : existing.display_order,
      numericId,
    ]
  );

  return formatCategory(res.rows[0]);
};

export const deleteCategory = async (id) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid category ID', 400);
  }

  const productsCheck = await query('SELECT id FROM products WHERE category_id = $1 LIMIT 1', [
    numericId,
  ]);
  if (productsCheck.rowCount > 0) {
    throw new AppError('Cannot delete category that still has products assigned', 409);
  }

  const childCheck = await query('SELECT id FROM categories WHERE parent_id = $1 LIMIT 1', [
    numericId,
  ]);
  if (childCheck.rowCount > 0) {
    throw new AppError('Cannot delete category that still has subcategories', 409);
  }

  const res = await query('DELETE FROM categories WHERE id = $1 RETURNING id', [numericId]);
  if (res.rowCount === 0) {
    throw new AppError('Category not found', 404);
  }
};

export const uploadCategoryImage = async (id, files) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid category ID', 400);
  }
  if (!Array.isArray(files) || files.length === 0) {
    throw new AppError('An image file is required', 400);
  }

  const existingRes = await query('SELECT id FROM categories WHERE id = $1 LIMIT 1', [numericId]);
  if (existingRes.rowCount === 0) {
    throw new AppError('Category not found', 404);
  }

  const file = files[0];
  const stored = await storageProvider.save({
    buffer: file.buffer,
    originalName: file.originalname,
    folder: `categories/${numericId}`,
  });

  const res = await query(
    `UPDATE categories
     SET image_url = $1,
         updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [stored.url, numericId]
  );

  return formatCategory(res.rows[0]);
};
