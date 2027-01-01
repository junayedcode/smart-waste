
import type { ApiResponse, PaginationMeta } from './types';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
export const BACKEND_URL = process.env.BACKEND_URL || API_BASE;

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, message: string, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type QueryValue = string | number | boolean | undefined | null;
export type QueryParams = Record<string, QueryValue>;

function buildUrl(path: string, query?: QueryParams, base?: string): string {
  const clean = path.startsWith('/api/') ? path : `/api${path.startsWith('/') ? path : `/${path}`}`;

  const requestBase =
    base ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}/api/backend`
      : API_BASE);

  const url = new URL(`${requestBase}${clean}`);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: QueryParams;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  cookie?: string;
  base?: string;
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, query, headers, signal, cookie, base } = options;
  const isFormData = body instanceof FormData;
  const url = buildUrl(path, query, base);

  const res = await fetch(url, {
    method,
    credentials: 'include',
    signal,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    cache: 'no-store',
  });

  let payload: ApiResponse<T> | null = null;

  try {
    payload = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(res.status, 'Unexpected response from server');
  }

  if (!res.ok || !payload?.success) {
    console.error(
      '\n========== FULL API ERROR ==========',
      JSON.stringify(
        {
          url,
          method,
          status: res.status,
          error: payload?.error,
        },
        null,
        2
      ),
      '\n====================================\n'
    );

    throw new ApiClientError(
      res.status,
      payload?.error?.message || `Request failed (${res.status})`,
      payload?.error?.code || 'API_ERROR',
      payload?.error?.details
    );
  }

  return payload.data;
}

export async function apiList<T>(
  path: string,
  query?: QueryParams,
  options: Omit<RequestOptions, 'query'> = {}
) {
  const { method = 'GET', body, headers, signal, cookie, base } = options;
  const isFormData = body instanceof FormData;

  const res = await fetch(buildUrl(path, query, base), {
    method,
    credentials: 'include',
    signal,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    cache: 'no-store',
  });

  let payload: ApiResponse<T[]> | null = null;

  try {
    payload = (await res.json()) as ApiResponse<T[]>;
  } catch {
    throw new ApiClientError(res.status, 'Unexpected response from server');
  }

  if (!res.ok || !payload?.success) {
    throw new ApiClientError(
      res.status,
      payload?.error?.message || `Request failed (${res.status})`
    );
  }

  return {
    data: payload.data,
    meta: payload.meta as PaginationMeta & { unreadCount?: number },
  };
}

export async function uploadImage(
  file: File,
  type: 'categories' | 'profiles' | 'waste' | 'proof'
): Promise<{ url: string; publicId: string }> {
  const formData = new FormData();
  formData.append('file', file);

  return apiFetch<{ url: string; publicId: string }>('/upload', {
    method: 'POST',
    query: { type },
    body: formData,
  });
}
