import { Router } from 'express';
import { z } from 'zod';
import { query } from '../../database/pool.js';
import { authenticateToken } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

const router = Router();
router.use(authenticateToken);

const addWishlistSchema = z.object({
  productId: z.coerce.number().int().positive('Product ID is required'),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const result = await query(
      `SELECT w.id AS wishlist_id, w.created_at AS saved_at,
              p.id, p.name, p.slug, p.material, p.product_type,
              c.name AS category_name,
              MIN(pv.retail_price) FILTER (WHERE pv.is_active = TRUE) AS min_price,
              (
                SELECT pi.url FROM product_images pi
                WHERE pi.product_id = p.id
                ORDER BY pi.is_primary DESC, pi.display_order ASC, pi.id ASC
                LIMIT 1
              ) AS primary_image
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_variants pv ON pv.product_id = p.id
       WHERE w.user_id = $1 AND p.is_active = TRUE
       GROUP BY w.id, p.id, c.name
       ORDER BY w.created_at DESC`,
      [req.user.id]
    );

    const items = result.rows.map((r) => ({
      wishlistId: r.wishlist_id,
      productId: r.id,
      name: r.name,
      slug: r.slug,
      material: r.material,
      productType: r.product_type,
      categoryName: r.category_name,
      minPrice: r.min_price !== null ? Number(r.min_price) : null,
      primaryImage: r.primary_image || null,
      savedAt: r.saved_at,
    }));

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Wishlist fetched successfully',
      data: { items },
    });
  })
);

router.post(
  '/',
  validateBody(addWishlistSchema),
  asyncHandler(async (req, res) => {
    const prodCheck = await query('SELECT id FROM products WHERE id = $1 AND is_active = TRUE', [
      req.body.productId,
    ]);
    if (prodCheck.rowCount === 0) {
      throw new AppError('Product not found', 404);
    }

    await query(
      `INSERT INTO wishlists (user_id, product_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [req.user.id, req.body.productId]
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Added to wishlist',
    });
  })
);

router.delete(
  '/:productId',
  asyncHandler(async (req, res) => {
    const productId = Number.parseInt(req.params.productId, 10);
    if (Number.isNaN(productId)) {
      throw new AppError('Invalid product ID', 400);
    }

    await query('DELETE FROM wishlists WHERE user_id = $1 AND product_id = $2', [
      req.user.id,
      productId,
    ]);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Removed from wishlist',
    });
  })
);

export default router;
