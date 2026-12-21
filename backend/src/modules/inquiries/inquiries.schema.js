import { z } from 'zod';

export const createInquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(150),
  email: z.string().trim().email('Please provide a valid email address').max(255),
  phone: z.string().trim().min(7, 'Please provide a valid phone number').max(30),
  subject: z.string().trim().min(2).max(150).default('Product Inquiry'),
  message: z.string().trim().min(5, 'Message must be at least 5 characters').max(3000),
});

export const updateInquiryStatusSchema = z.object({
  status: z.enum(['new', 'reviewed', 'resolved']),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
});
