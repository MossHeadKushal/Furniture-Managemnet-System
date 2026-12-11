import { z } from 'zod';

const shippingAddressSchema = z.object({
  recipientName: z.string().trim().min(2, 'Recipient name is required').max(150),
  phone: z.string().trim().min(7, 'Phone number is required').max(30),
  province: z.string().trim().max(100).nullable().optional(),
  city: z.string().trim().min(2, 'City is required').max(100),
  streetAddress: z.string().trim().min(3, 'Street address is required').max(500),
  postalCode: z.string().trim().max(30).nullable().optional(),
});

export const createOrderSchema = z
  .object({
    addressId: z.coerce.number().int().positive().optional(),
    shippingAddress: shippingAddressSchema.optional(),
    deliveryMethod: z.enum(['white_glove', 'showroom_pickup']).default('white_glove'),
    paymentMethod: z.enum(['cod', 'bank_transfer', 'digital_payment', 'credit']),
    paymentProvider: z.enum(['esewa', 'khalti']).nullable().optional(),
    deliveryNotes: z.string().trim().max(1000).nullable().optional(),
    idempotencyKey: z.string().trim().max(120).optional(),
  })
  .refine((data) => Boolean(data.addressId || data.shippingAddress), {
    message: 'Either addressId or shippingAddress is required',
    path: ['addressId'],
  });
