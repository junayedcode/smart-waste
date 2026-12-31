import { z } from 'zod';

export const operatorCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150).toLowerCase(),
  password: z.string().min(8).max(128),
  phone: z.string().trim().min(6).max(30).optional(),
});

export const operatorUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(6).max(30).optional(),
  isActive: z.boolean().optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(6).max(30).optional().or(z.literal('')),
  image: z.string().trim().url().optional().or(z.literal('')),
});
