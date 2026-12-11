import { z } from 'zod';

export const addCartItemSchema = z.object({
  variantId: z.coerce.number().int().positive('Variant ID is required'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(100),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0, 'Quantity cannot be negative').max(100),
});
