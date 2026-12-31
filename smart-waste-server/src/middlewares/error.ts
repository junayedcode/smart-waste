import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { ApiError } from '../utils/apiError';
import { sendError } from '../utils/apiResponse';

export function notFoundHandler(_req: Request, res: Response) {
  return sendError(res, 404, 'Endpoint not found', 'NOT_FOUND');
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return sendError(res, err.statusCode, err.message, err.code, err.details);
  }

  if (err instanceof ZodError) {
    return sendError(res, 400, 'Validation failed', 'VALIDATION_ERROR', err.issues);
  }

  if (err instanceof multer.MulterError) {
    return sendError(res, 400, err.message, 'UPLOAD_ERROR');
  }

  const mongoErr = err as { code?: number; keyPattern?: Record<string, unknown>; name?: string; errors?: Record<string, { message: string }> };
  if (mongoErr?.code === 11000) {
    const field = Object.keys(mongoErr.keyPattern ?? {})[0] ?? 'field';
    return sendError(res, 409, `A record with this ${field} already exists`, 'DUPLICATE_KEY');
  }
  if (mongoErr?.name === 'ValidationError') {
    const messages = Object.values(mongoErr.errors ?? {}).map((e) => e.message);
    return sendError(res, 400, messages.join('; ') || 'Invalid data', 'MONGOOSE_VALIDATION');
  }
  if (mongoErr?.name === 'CastError') {
    return sendError(res, 400, 'Invalid identifier format', 'CAST_ERROR');
  }

  console.error('[Unhandled Error]', err);
  return sendError(res, 500, 'Internal server error', 'INTERNAL_SERVER_ERROR');
}
