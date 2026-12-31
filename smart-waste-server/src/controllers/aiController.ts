import { z } from 'zod';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { chatWithAssistant, type ChatMessageInput } from '../services/aiService';

const chatSchema = z.object({
  message: z.string().trim().min(1).max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1000),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

export const chatHandler = asyncHandler(async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) throw ApiError.badRequest('Please provide a valid message');
  const result = await chatWithAssistant(parsed.data.message, parsed.data.history as ChatMessageInput[]);
  sendSuccess(res, result);
});
