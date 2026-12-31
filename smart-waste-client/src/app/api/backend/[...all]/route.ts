import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { BACKEND_URL } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ all: string[] }> };

async function proxy(req: NextRequest, context: Context) {
  const { all } = await context.params;
  const target = new URL(`${BACKEND_URL}/${all.join('/')}`);
  target.search = req.nextUrl.search;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (['host', 'content-length', 'connection', 'transfer-encoding'].includes(key)) return;
    headers.set(key, value);
  });

  const hasBody = !['GET', 'HEAD'].includes(req.method);
  const body = hasBody ? await req.arrayBuffer() : undefined;
  let upstream: Response;
  try {
    upstream = await fetch(target.toString(), {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { success: false, error: { message: 'API service is unreachable', code: 'API_UNAVAILABLE' } },
      { status: 503 }
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(key)) return;
    responseHeaders.set(key, value);
  });
  const setCookies = upstream.headers.getSetCookie?.() ?? [];
  if (setCookies.length) {
    responseHeaders.delete('set-cookie');
    setCookies.forEach((cookie) => responseHeaders.append('set-cookie', cookie));
  }

  return new NextResponse(upstream.status === 204 ? null : await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export {
  proxy as GET,
  proxy as POST,
  proxy as PUT,
  proxy as PATCH,
  proxy as DELETE,
  proxy as OPTIONS,
};
