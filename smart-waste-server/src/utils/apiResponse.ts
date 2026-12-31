import type { Response } from 'express';
import type { PaginationMeta } from '../types';

export function sendSuccess<T>(
  res: Response,
  data: T,
  message?: string,
  statusCode = 200,
  meta?: PaginationMeta & { unreadCount?: number }
) {
  return res.status(statusCode).json({
    success: true,
    ...(message ? { message } : {}),
    data,
    ...(meta ? { meta } : {}),
  });
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  code = 'API_ERROR',
  details?: unknown
) {
  return res.status(statusCode).json({
    success: false,
    error: { message, code, ...(details !== undefined ? { details } : {}) },
  });
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function parsePagination(query: Record<string, unknown>, defaultLimit = 10) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || defaultLimit));
  const sortRaw = typeof query.sort === 'string' ? query.sort : '-createdAt';
  return { page, limit, skip: (page - 1) * limit, sort: sortRaw };
}
