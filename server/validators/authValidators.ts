import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid administrator email address').optional(),
  username: z.string().trim().min(1).optional(),
  password: z.string().min(1, 'Password is required'),
}).refine((data) => Boolean(data.email || data.username), {
  message: 'Email address is required',
  path: ['email'],
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long'),
  confirmPassword: z.string().optional(),
}).refine(
  (data) => !data.confirmPassword || data.newPassword === data.confirmPassword,
  {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword'],
  }
);
