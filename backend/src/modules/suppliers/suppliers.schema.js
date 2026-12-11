import { z } from 'zod';

export const createSupplierSchema = z.object({
  name: z.string().trim().min(2, 'Supplier name is required').max(200),
  code: z.string().trim().min(2, 'Supplier code is required').max(50),
  contactName: z.string().trim().min(2, 'Contact name is required').max(150),
  phone: z.string().trim().min(7, 'Phone is required').max(30),
  email: z.string().trim().email().nullable().optional().or(z.literal('')),
  address: z.string().trim().min(3, 'Address is required').max(500),
  city: z.string().trim().max(100).nullable().optional(),
  suppliedProducts: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial();
