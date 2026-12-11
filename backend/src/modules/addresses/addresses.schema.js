import { z } from 'zod';

export const addressSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(50).default('Home'),
  recipientName: z.string().trim().min(2, 'Recipient name is required').max(150),
  phone: z.string().trim().min(7, 'Phone number is required').max(30),
  province: z.string().trim().max(100).nullable().optional(),
  city: z.string().trim().min(2, 'City is required').max(100),
  streetAddress: z.string().trim().min(3, 'Street address is required').max(500),
  postalCode: z.string().trim().max(30).nullable().optional(),
  isDefault: z.boolean().optional().default(false),
});
