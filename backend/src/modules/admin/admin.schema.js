import { z } from 'zod';

export const businessApprovalSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  rejectionReason: z.string().trim().max(500).optional().nullable(),
});
