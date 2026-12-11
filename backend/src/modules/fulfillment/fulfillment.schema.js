import { z } from 'zod';

export const assignDeliverySchema = z.object({
  orderId: z.coerce.number().int().positive('Order ID is required'),
  driverName: z.string().trim().min(2).max(150).nullable().optional(),
  driverPhone: z.string().trim().min(7).max(30).nullable().optional(),
  vehicleInfo: z.string().trim().max(120).nullable().optional(),
  scheduledDate: z.string().nullable().optional(),
  deliveryCharge: z.coerce.number().min(0).optional(),
  deliveryNotes: z.string().trim().max(1000).nullable().optional(),
});

export const updateDeliveryStatusSchema = z.object({
  status: z.enum([
    'pending',
    'assigned',
    'dispatched',
    'in_transit',
    'delivered',
    'failed',
    'returned',
  ]),
  deliveryNotes: z.string().trim().max(1000).nullable().optional(),
});

export const scheduleInstallationSchema = z.object({
  orderId: z.coerce.number().int().positive('Order ID is required'),
  scheduledDate: z.string().min(4, 'Scheduled date is required'),
  technicianName: z.string().trim().max(150).nullable().optional(),
  technicianPhone: z.string().trim().max(30).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const updateInstallationSchema = z.object({
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const createCustomFurnitureSchema = z.object({
  orderId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(2, 'Title is required').max(200),
  dimensions: z.string().trim().max(120).nullable().optional(),
  material: z.string().trim().max(150).nullable().optional(),
  finish: z.string().trim().max(120).nullable().optional(),
  specifications: z.string().trim().min(5, 'Specifications are required').max(2000),
  estimatedCompletionDate: z.string().nullable().optional(),
});

export const updateCustomProductionSchema = z.object({
  productionStatus: z.enum([
    'design_review',
    'material_sourcing',
    'in_production',
    'finishing',
    'quality_check',
    'ready',
  ]),
  estimatedCompletionDate: z.string().nullable().optional(),
});

export const registerWarrantySchema = z.object({
  orderId: z.coerce.number().int().positive('Order ID is required'),
  orderItemId: z.coerce.number().int().positive('Order item ID is required'),
  warrantyMonths: z.coerce.number().int().min(1).max(240).optional().default(120),
});

export const createReturnRequestSchema = z.object({
  orderId: z.coerce.number().int().positive('Order ID is required'),
  reason: z.string().trim().min(5, 'Return reason is required').max(1000),
});

export const reviewReturnRequestSchema = z.object({
  status: z.enum(['approved', 'rejected', 'completed']),
  adminNotes: z.string().trim().max(500).nullable().optional(),
});
