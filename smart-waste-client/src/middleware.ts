import { NextResponse, type NextRequest } from 'next/server';
import { BACKEND_URL } from '@/lib/api';
import type { Role } from '@/lib/types';

function roleHome(role: Role): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'operator') return '/operator/dashboard';
  return '/dashboard';
}

async function verifyUser(cookie: string | null) {
  if (!cookie) return null;
  try {
    const res = await fetch(`${BACKEND_URL}/api/me`, {
      headers: { Cookie: cookie },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { success: boolean; data?: { role: Role } };
    return json.success && json.data ? json.data : null;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const user = await verifyUser(req.headers.get('cookie'));
  const target = pathname + search;

  const areaRole: Role | null = pathname.startsWith('/admin')
    ? 'admin'
    : pathname.startsWith('/operator')
      ? 'operator'
      : pathname.startsWith('/dashboard')
        ? 'customer'
        : null;

  if (areaRole) {
    if (!user) {
      const login = new URL('/login', req.url);
      login.searchParams.set('redirect', target);
      return NextResponse.redirect(login);
    }
    if (user.role !== areaRole) {
      // Send the user to their own dashboard; block cross-role access entirely.
      return NextResponse.redirect(new URL(roleHome(user.role), req.url));
    }
  }

  if ((pathname === '/login' || pathname === '/register') && user) {
    return NextResponse.redirect(new URL(roleHome(user.role), req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/operator/:path*', '/admin/:path*', '/login', '/register'],
};
