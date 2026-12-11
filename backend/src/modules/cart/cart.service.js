import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';
import { getVariantInventorySummary } from '../inventory/inventory.service.js';
import { getPricingForVariant } from '../pricing/pricing.service.js';

const FREE_DELIVERY_THRESHOLD_NPR = 75000;
const STANDARD_DELIVERY_CHARGE_NPR = 1500;

export const getOrCreateCart = async (userId, client = null) => {
  const executor = client || { query };
  await executor.query(
    `INSERT INTO carts (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );
  const res = await executor.query('SELECT * FROM carts WHERE user_id = $1 LIMIT 1', [userId]);
  return res.rows[0];
};

export const buildCartSummary = async (user, deliveryMethod = 'white_glove') => {
  const cart = await getOrCreateCart(user.id);

  const itemsRes = await query(
    `SELECT ci.id AS item_id, ci.quantity, ci.variant_id,
            pv.sku, pv.variant_name, pv.size, pv.color, pv.material AS variant_material,
            pv.retail_price, pv.is_active AS variant_active,
            p.id AS product_id, p.name AS product_name, p.slug AS product_slug,
            p.product_type, p.is_active AS product_active,
            (
              SELECT pi.url FROM product_images pi
              WHERE pi.product_id = p.id
              ORDER BY pi.is_primary DESC, pi.display_order ASC, pi.id ASC
              LIMIT 1
            ) AS primary_image
     FROM cart_items ci
     JOIN product_variants pv ON pv.id = ci.variant_id
     JOIN products p ON p.id = pv.product_id
     WHERE ci.cart_id = $1
     ORDER BY ci.id ASC`,
    [cart.id]
  );

  const items = [];
  let subtotalAmount = 0;
  let totalRetailAmount = 0;

  for (const row of itemsRes.rows) {
    const pricing = await getPricingForVariant(row.variant_id, {
      user,
      qty: row.quantity,
    });
    const inv = await getVariantInventorySummary(row.variant_id, false);

    const unitPrice = pricing.effectivePrice;
    const lineTotal = Number((unitPrice * row.quantity).toFixed(2));
    const retailLineTotal = Number((pricing.retailPrice * row.quantity).toFixed(2));

    subtotalAmount += lineTotal;
    totalRetailAmount += retailLineTotal;

    items.push({
      id: row.item_id,
      variantId: row.variant_id,
      productId: row.product_id,
      productName: row.product_name,
      productSlug: row.product_slug,
      productType: row.product_type,
      variantName: row.variant_name,
      sku: row.sku,
      size: row.size,
      color: row.color,
      material: row.variant_material,
      primaryImage: row.primary_image || null,
      quantity: row.quantity,
      unitPrice,
      retailPrice: pricing.retailPrice,
      priceSource: pricing.priceSource,
      lineTotal,
      availableQty: inv.availableQty,
      inStock: row.product_type === 'made_to_order' ? true : inv.availableQty >= row.quantity,
    });
  }

  subtotalAmount = Number(subtotalAmount.toFixed(2));
  const discountAmount = Number(Math.max(0, totalRetailAmount - subtotalAmount).toFixed(2));
  const deliveryCharge =
    items.length === 0 ||
    deliveryMethod === 'showroom_pickup' ||
    subtotalAmount >= FREE_DELIVERY_THRESHOLD_NPR
      ? 0
      : STANDARD_DELIVERY_CHARGE_NPR;
  const totalAmount = Number((subtotalAmount + deliveryCharge).toFixed(2));

  return {
    cartId: cart.id,
    items,
    itemCount: items.reduce((acc, item) => acc + item.quantity, 0),
    summary: {
      subtotalAmount,
      deliveryCharge,
      discountAmount,
      totalAmount,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD_NPR,
      currency: 'NPR',
    },
  };
};

export const addCartItem = async (user, { variantId, quantity }) => {
  const variantRes = await query(
    `SELECT pv.id, pv.is_active AS variant_active, p.is_active AS product_active, p.product_type
     FROM product_variants pv
     JOIN products p ON p.id = pv.product_id
     WHERE pv.id = $1
     LIMIT 1`,
    [variantId]
  );

  if (variantRes.rowCount === 0) {
    throw new AppError('Product variant not found', 404);
  }
  const v = variantRes.rows[0];
  if (!v.variant_active || !v.product_active) {
    throw new AppError('This product variant is currently unavailable', 400);
  }

  await withTransaction(async (client) => {
    const cart = await getOrCreateCart(user.id, client);

    const existingRes = await client.query(
      'SELECT id, quantity FROM cart_items WHERE cart_id = $1 AND variant_id = $2 LIMIT 1',
      [cart.id, variantId]
    );
    const nextQty = existingRes.rowCount > 0 ? existingRes.rows[0].quantity + quantity : quantity;

    if (v.product_type === 'standard') {
      const inv = await getVariantInventorySummary(variantId, false);
      if (inv.availableQty < nextQty) {
        throw new AppError(
          `Only ${inv.availableQty} unit(s) available in stock for this variant`,
          409
        );
      }
    }

    if (existingRes.rowCount > 0) {
      await client.query(
        'UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2',
        [nextQty, existingRes.rows[0].id]
      );
    } else {
      await client.query(
        'INSERT INTO cart_items (cart_id, variant_id, quantity) VALUES ($1, $2, $3)',
        [cart.id, variantId, nextQty]
      );
    }
  });

  return buildCartSummary(user);
};

export const updateCartItem = async (user, itemId, { quantity }) => {
  const numericItemId = Number.parseInt(itemId, 10);
  if (Number.isNaN(numericItemId)) {
    throw new AppError('Invalid cart item ID', 400);
  }

  const cart = await getOrCreateCart(user.id);
  const itemRes = await query(
    `SELECT ci.id, ci.variant_id, p.product_type
     FROM cart_items ci
     JOIN product_variants pv ON pv.id = ci.variant_id
     JOIN products p ON p.id = pv.product_id
     WHERE ci.id = $1 AND ci.cart_id = $2
     LIMIT 1`,
    [numericItemId, cart.id]
  );

  if (itemRes.rowCount === 0) {
    throw new AppError('Cart item not found', 404);
  }

  if (quantity === 0) {
    await query('DELETE FROM cart_items WHERE id = $1', [numericItemId]);
    return buildCartSummary(user);
  }

  const item = itemRes.rows[0];
  if (item.product_type === 'standard') {
    const inv = await getVariantInventorySummary(item.variant_id, false);
    if (inv.availableQty < quantity) {
      throw new AppError(
        `Only ${inv.availableQty} unit(s) available in stock for this variant`,
        409
      );
    }
  }

  await query('UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2', [
    quantity,
    numericItemId,
  ]);

  return buildCartSummary(user);
};

export const removeCartItem = async (user, itemId) => {
  const numericItemId = Number.parseInt(itemId, 10);
  if (Number.isNaN(numericItemId)) {
    throw new AppError('Invalid cart item ID', 400);
  }

  const cart = await getOrCreateCart(user.id);
  const res = await query('DELETE FROM cart_items WHERE id = $1 AND cart_id = $2 RETURNING id', [
    numericItemId,
    cart.id,
  ]);
  if (res.rowCount === 0) {
    throw new AppError('Cart item not found', 404);
  }

  return buildCartSummary(user);
};

export const clearCart = async (user) => {
  const cart = await getOrCreateCart(user.id);
  await query('DELETE FROM cart_items WHERE cart_id = $1', [cart.id]);
  return buildCartSummary(user);
};
