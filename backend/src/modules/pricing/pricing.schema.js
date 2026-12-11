import { z } from 'zod';

export const createPricingRuleSchema = z
  .object({
    variantId: z.coerce.number().int().positive('Variant ID is required'),
    ruleType: z.enum(['wholesale_tier', 'business_specific']),
    businessProfileId: z.coerce.number().int().positive().nullable().optional(),
    minQty: z.coerce.number().int().min(1, 'Minimum quantity must be at least 1').default(1),
    maxQty: z.coerce.number().int().positive().nullable().optional(),
    unitPrice: z.coerce.number().min(0, 'Unit price must be 0 or greater'),
    startsAt: z.string().datetime({ offset: true }).nullable().optional().or(z.literal('')),
    endsAt: z.string().datetime({ offset: true }).nullable().optional().or(z.literal('')),
    isActive: z.boolean().optional().default(true),
  })
  .refine(
    (data) => {
      if (data.ruleType === 'business_specific' && !data.businessProfileId) {
        return false;
      }
      if (data.ruleType === 'wholesale_tier' && data.businessProfileId) {
        return false;
      }
      return true;
    },
    {
      message:
        'businessProfileId is required for business_specific rules and must be omitted for wholesale_tier rules',
      path: ['businessProfileId'],
    }
  )
  .refine((data) => !data.maxQty || data.maxQty >= data.minQty, {
    message: 'maxQty must be greater than or equal to minQty',
    path: ['maxQty'],
  });

export const updatePricingRuleSchema = z.object({
  minQty: z.coerce.number().int().min(1).optional(),
  maxQty: z.coerce.number().int().positive().nullable().optional(),
  unitPrice: z.coerce.number().min(0).optional(),
  startsAt: z.string().datetime({ offset: true }).nullable().optional().or(z.literal('')),
  endsAt: z.string().datetime({ offset: true }).nullable().optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});
