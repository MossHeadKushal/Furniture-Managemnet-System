import { z } from 'zod';

export const createPaymentSchema = z.object({
  orderId: z.coerce.number().int().positive('Order ID is required'),
  paymentMethod: z.enum(['cash', 'bank_transfer', 'digital_payment', 'credit']),
  provider: z.string().trim().max(80).nullable().optional(),
  amount: z.coerce.number().positive('Payment amount must be greater than zero'),
  paymentReference: z.string().trim().max(150).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  idempotencyKey: z.string().trim().max(120).optional(),
});

export const confirmPaymentSchema = z.object({
  status: z.enum(['successful', 'failed']),
  paymentReference: z.string().trim().max(150).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const providerCallbackSchema = z.object({
  paymentId: z.coerce.number().int().positive().optional(),
  paymentReference: z.string().trim().min(1).max(150).optional(),
  status: z.enum(['successful', 'failed']),
  providerReference: z.string().trim().max(150).optional(),
  idempotencyKey: z.string().trim().min(1).max(120),
});

export const createRefundSchema = z.object({
  amount: z.coerce.number().positive('Refund amount must be greater than zero'),
  reason: z.string().trim().min(3, 'Refund reason is required').max(500),
  refundReference: z.string().trim().max(150).nullable().optional(),
});
