import { z } from 'zod';

export const adjustInventorySchema = z.object({
  variantId: z.coerce.number().int().positive('Variant ID is required'),
  warehouseId: z.coerce.number().int().positive('Warehouse ID is required'),
  movementType: z.enum(['purchase', 'sale', 'return', 'adjustment', 'reservation', 'release']),
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole number')
    .refine((val) => val !== 0, 'Quantity cannot be zero'),
  reason: z.string().trim().min(3, 'Reason is required').max(255),
  referenceType: z.string().trim().min(2, 'Reference type is required').max(80),
  referenceId: z.string().trim().min(1, 'Reference ID is required').max(120),
});

export const transferInventorySchema = z
  .object({
    variantId: z.coerce.number().int().positive('Variant ID is required'),
    fromWarehouseId: z.coerce.number().int().positive('Source warehouse is required'),
    toWarehouseId: z.coerce.number().int().positive('Destination warehouse is required'),
    quantity: z.coerce.number().int().positive('Transfer quantity must be greater than zero'),
    reason: z.string().trim().min(3, 'Reason is required').max(255),
    referenceId: z.string().trim().min(1, 'Reference ID is required').max(120),
  })
  .refine((data) => data.fromWarehouseId !== data.toWarehouseId, {
    message: 'Source and destination warehouses must be different',
    path: ['toWarehouseId'],
  });

export const setStockSchema = z.object({
  variantId: z.coerce.number().int().positive('Variant ID is required'),
  quantity: z.coerce.number().int('Stock quantity must be a whole number').min(0, 'Stock cannot be negative'),
});
