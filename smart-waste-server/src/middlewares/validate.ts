import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { ApiError } from '../utils/apiError';

export const validate =
  (schema: ZodType, source: 'body' | 'query' | 'params' = 'body') =>
  (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      return next(
        ApiError.badRequest('Validation failed', parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })))
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (req as any)[source] = parsed.data;
    next();
  };
