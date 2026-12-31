import { z } from 'zod';

export const areaCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(500),
  postalCodes: z.array(z.string().trim().min(1).max(20)).max(30).optional().default([]),
  active: z.boolean().optional().default(true),
});

export const areaUpdateSchema = areaCreateSchema.partial();
