import { z } from 'zod';

export const variantInputSchema = z.object({
  sku: z.string().trim().min(2, 'SKU is required').max(100),
  variantName: z.string().trim().min(1, 'Variant name is required').max(180),
  size: z.string().trim().max(120).nullable().optional(),
  color: z.string().trim().max(80).nullable().optional(),
  material: z.string().trim().max(150).nullable().optional(),
  retailPrice: z.coerce.number().min(0, 'Retail price must be 0 or greater'),
  costPrice: z.coerce.number().min(0, 'Cost price must be 0 or greater').nullable().optional(),
  weightKg: z.coerce.number().min(0, 'Weight must be 0 or greater').nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateVariantSchema = variantInputSchema.partial();

export const createProductSchema = z.object({
  categoryId: z.coerce.number().int().positive('Category is required'),
  name: z.string().trim().min(2, 'Product name is required').max(200),
  slug: z.string().trim().max(220).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  brand: z.string().trim().max(120).optional().default('Swastik Interior'),
  material: z.string().trim().max(150).nullable().optional(),
  productType: z.enum(['standard', 'made_to_order']).optional().default('standard'),
  isActive: z.boolean().optional().default(true),
  variants: z.array(variantInputSchema).optional(),
});

export const updateProductSchema = createProductSchema.omit({ variants: true }).partial();

export const updateImageSchema = z.object({
  isPrimary: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
  variantId: z.coerce.number().int().positive().nullable().optional(),
  altText: z.string().trim().max(255).nullable().optional(),
});
