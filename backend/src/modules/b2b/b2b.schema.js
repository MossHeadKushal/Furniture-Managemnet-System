import { z } from 'zod';

export const requestQuotationSchema = z.object({
  requirements: z.string().trim().max(2000).nullable().optional(),
  items: z
    .array(
      z.object({
        variantId: z.coerce.number().int().positive('Variant ID is required'),
        requestedQty: z.coerce.number().int().min(1, 'Requested quantity must be at least 1'),
        notes: z.string().trim().max(500).nullable().optional(),
      })
    )
    .min(1, 'At least one product variant is required'),
});

export const respondQuotationSchema = z.object({
  action: z.enum(['accept', 'reject']),
});

export const adminReviewQuotationSchema = z.object({
  status: z.enum(['under_review', 'sent', 'rejected']),
  adminNotes: z.string().trim().max(2000).nullable().optional(),
  discountAmount: z.coerce.number().min(0).optional().default(0),
  validUntil: z.string().datetime({ offset: true }).nullable().optional().or(z.literal('')),
  items: z
    .array(
      z.object({
        id: z.coerce.number().int().positive(),
        quotedUnitPrice: z.coerce.number().min(0),
      })
    )
    .optional(),
});

export const convertQuotationSchema = z.object({
  paymentMethod: z.enum(['bank_transfer', 'credit', 'cod']).default('bank_transfer'),
  deliveryMethod: z.enum(['white_glove', 'showroom_pickup']).default('white_glove'),
  deliveryNotes: z.string().trim().max(1000).nullable().optional(),
});

export const updateBusinessCreditSchema = z.object({
  action: z.enum(['configure', 'payment', 'adjustment']),
  creditEnabled: z.boolean().optional(),
  creditLimit: z.coerce.number().min(0).optional(),
  amount: z.coerce.number().optional(),
  reference: z.string().trim().max(120).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});
