import { cookies } from 'next/headers';
import { apiFetch, apiList, type QueryParams } from './api';
import type { User } from './types';

export async function getServerCookieHeader(): Promise<string | undefined> {
  const store = await cookies();
  const entries = store.getAll();
  if (!entries.length) return undefined;
  return entries.map((c) => `${c.name}=${c.value}`).join('; ');
}

export async function serverApiFetch<T>(path: string, query?: QueryParams, method: 'GET' | 'POST' = 'GET') {
  const cookie = await getServerCookieHeader();
  return apiFetch<T>(path, { query, method, cookie, base: process.env.BACKEND_URL || 'http://localhost:5000' });
}

export async function serverApiList<T>(path: string, query?: QueryParams) {
  const cookie = await getServerCookieHeader();
  return apiList<T>(path, query, { cookie, base: process.env.BACKEND_URL || 'http://localhost:5000' });
}

export async function getServerUser(): Promise<User | null> {
  try {
    return await serverApiFetch<User>('/me');
  } catch {
    return null;
  }
}
