import { z } from 'zod';

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(150),
    email: z
      .string()
      .trim()
      .email('Invalid email address')
      .optional()
      .or(z.literal('')),
    phone: z
      .string()
      .trim()
      .min(7, 'Phone number must be at least 7 digits')
      .max(25)
      .optional()
      .or(z.literal('')),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either email or phone number is required',
    path: ['email'],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or phone number is required'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(3, 'Registered email or phone number is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Invalid reset token'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});
