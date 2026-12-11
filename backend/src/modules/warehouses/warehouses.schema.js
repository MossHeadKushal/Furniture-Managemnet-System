import { z } from 'zod';

export const createWarehouseSchema = z.object({
  name: z.string().trim().min(2, 'Warehouse name is required').max(150),
  code: z.string().trim().min(2, 'Warehouse code is required').max(50),
  address: z.string().trim().min(3, 'Address is required').max(500),
  city: z.string().trim().min(2, 'City is required').max(100),
  phone: z.string().trim().max(30).nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateWarehouseSchema = createWarehouseSchema.partial();
