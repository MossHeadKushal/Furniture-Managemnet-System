import { z } from 'zod';

export const createPurchaseOrderSchema = z.object({
  supplierId: z.coerce.number().int().positive('Supplier is required'),
  warehouseId: z.coerce.number().int().positive('Destination warehouse is required'),
  expectedDeliveryDate: z.string().optional().nullable(),
  notes: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(['draft', 'submitted']).optional().default('draft'),
  items: z
    .array(
      z.object({
        variantId: z.coerce.number().int().positive('Variant ID is required'),
        orderedQty: z.coerce.number().int().min(1, 'Ordered quantity must be at least 1'),
        unitCost: z.coerce.number().min(0, 'Unit cost must be 0 or greater'),
      })
    )
    .min(1, 'At least one item is required'),
});

export const updatePoStatusSchema = z.object({
  status: z.enum(['submitted', 'approved', 'cancelled']),
});

export const receiveGoodsSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.coerce.number().int().positive(),
        receiveQty: z.coerce.number().int().min(1, 'Receive quantity must be at least 1'),
      })
    )
    .min(1, 'At least one item to receive is required'),
  notes: z.string().trim().max(500).optional(),
});
