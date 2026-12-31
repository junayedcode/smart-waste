import { z } from 'zod';
import { imageUrlSchema } from './common';

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(1000),
  image: imageUrlSchema,
  pricePerKg: z.coerce.number().min(0).max(100000),
  active: z.boolean().optional().default(true),
  acceptedItems: z.array(z.string().trim().min(1).max(80)).max(20).optional().default([]),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();
