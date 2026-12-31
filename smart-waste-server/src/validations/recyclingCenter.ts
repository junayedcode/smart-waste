import { z } from 'zod';

export const recyclingCenterCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5).max(300),
  active: z.boolean().optional().default(true),
});

export const recyclingCenterUpdateSchema = recyclingCenterCreateSchema.partial();
