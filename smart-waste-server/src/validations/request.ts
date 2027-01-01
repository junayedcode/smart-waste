import { z } from 'zod';
import { TIME_SLOTS } from '../utils/domain';
import { imageUrlSchema, objectIdSchema } from './common';

export const createRequestSchema = z.object({
  areaId: objectIdSchema,
  items: z
    .array(
      z.object({
        categoryId: objectIdSchema,
        estimatedKg: z.coerce.number().positive().max(10000),
        description: z.string().trim().max(500).optional(),
        imageUrl: imageUrlSchema.optional().or(z.literal('')),
      })
    )
    .min(1, 'Select at least one waste category')
    .max(20)
    .refine((items) => new Set(items.map((i) => i.categoryId)).size === items.length, {
      message: 'Duplicate waste categories are not allowed',
    }),
  address: z.object({
    street: z.string().trim().min(5).max(300),
    landmark: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(100),
  }),
  preferredDate: z.coerce.date(),
  preferredTimeSlot: z.enum(TIME_SLOTS),
  instructions: z.string().trim().max(1000).optional(),
  wasteImageUrl: imageUrlSchema.optional().or(z.literal('')),
});

export const scheduleSchema = z.object({
  scheduledDate: z.coerce.date(),
  timeSlot: z.enum(TIME_SLOTS),
  notes: z.string().trim().max(500).optional(),
});

export const collectSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: objectIdSchema,
        actualKg: z.coerce.number().min(0).max(10000),
      })
    )
    .min(1),
  proofImageUrl: imageUrlSchema.optional().or(z.literal('')),
  notes: z.string().trim().max(1000).optional(),
});

export const recyclingSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: objectIdSchema,
        recyclableKg: z.coerce.number().min(0).max(10000),
        nonRecyclableKg: z.coerce.number().min(0).max(10000),
        recyclingCenterId: objectIdSchema.optional().or(z.literal('')),
        processed: z.boolean(),
      })
    )
    .min(1),
  notes: z.string().trim().min(1, 'Recycling notes are required').max(1000),
});

export const approveSchema = z.object({ operatorId: z.string().min(1, 'Select an operator') });
export const rejectSchema = z.object({ reason: z.string().trim().min(5).max(500) });
export const cancelSchema = z.object({ reason: z.string().trim().min(3).max(500).optional() });
