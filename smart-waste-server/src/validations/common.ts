import { z } from 'zod';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier');
// Express exposes route parameters as an object, so validate the `id` field
// instead of applying the string schema to the whole req.params object.
export const objectIdParamsSchema = z.object({ id: objectIdSchema });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  sort: z.string().max(60).optional(),
  search: z.string().trim().max(120).optional(),
  status: z.string().max(40).optional(),
  paymentStatus: z.string().max(40).optional(),
  active: z.enum(['true', 'false']).optional(),
  categoryId: z.string().optional(),
  areaId: z.string().optional(),
  operatorId: z.string().optional(),
  customerId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export const imageUrlSchema = z.union([
  z
    .string()
    .trim()
    .url('Must be a valid image URL')
    .refine((v) => v.startsWith('https://') || v.startsWith('http://'), 'Must be an http(s) URL'),
  z
    .string()
    .trim()
    .regex(/^\/images\/[a-zA-Z0-9._-]+\.(svg|png|jpe?g|webp)$/, 'Must be a valid /images asset'),
]);
