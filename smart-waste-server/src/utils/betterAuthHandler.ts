import type { RequestHandler } from 'express';
import { getAuth } from '../config/auth';

/**
 * Bridges Express requests to Better Auth's Web Request/Response handler.
 *
 * `better-auth/node` is ESM-only; importing it from a CommonJS Express build
 * fails on Vercel's serverless Node runtime (ERR_REQUIRE_ESM). Calling the core
 * `auth.handler(Request)` directly avoids that subpath entirely while keeping
 * streaming request bodies and multiple Set-Cookie headers intact.
 */
export const betterAuthHandler: RequestHandler = async (req, res, next) => {
  try {
    const forwardedHost = req.headers['x-forwarded-host'];
    const host = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) || req.headers.host;
    const forwardedProto = req.headers['x-forwarded-proto'];
    const proto = (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto) || req.protocol;
    const url = new URL(req.originalUrl, `${proto}://${host}`);

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
      else headers.set(key, value);
    }
    if (host) headers.set('host', host);

    const method = req.method.toUpperCase();
    let body: Buffer | undefined;
    if (method !== 'GET' && method !== 'HEAD') {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      body = Buffer.concat(chunks);
    }

    const webRequest = new Request(url.toString(), {
      method,
      headers,
      body,
      ...(body ? { duplex: 'half' } : {}),
    } as RequestInit & { duplex?: 'half' });

    const auth = await getAuth();
    const response = await auth.handler(webRequest);
    res.status(response.status);
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'set-cookie') return;
      res.setHeader(key, value);
    });
    const cookies = response.headers.getSetCookie?.() ?? [];
    if (cookies.length) res.setHeader('set-cookie', cookies);

    const buffer = Buffer.from(await response.arrayBuffer());
    if (method === 'HEAD') return res.end();
    return res.send(buffer);
  } catch (error) {
    return next(error);
  }
};
