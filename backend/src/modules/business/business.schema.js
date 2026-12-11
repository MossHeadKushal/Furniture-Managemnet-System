import { z } from 'zod';

export const registerBusinessSchema = z.object({
  businessName: z.string().trim().min(2, 'Business name is required').max(200),
  registrationNumber: z.string().trim().min(2, 'Registration number is required').max(100),
  panNumber: z.string().trim().min(5, 'PAN number is required').max(100),
  businessAddress: z.string().trim().min(5, 'Business address is required').max(500),
  contactName: z.string().trim().min(2, 'Contact name is required').max(150),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(30),
  email: z.string().trim().email('Valid email address is required').max(255),
});
