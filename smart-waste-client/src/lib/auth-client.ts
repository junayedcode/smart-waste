import { createAuthClient } from 'better-auth/react';

/**
 * All Better Auth calls go through the Next.js same-origin proxy (/api/auth/*),
 * which forwards them to the Express backend with cookies intact.
 */
export const authClient = createAuthClient({
  baseURL: typeof window !== 'undefined' ? window.location.origin : process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  basePath: '/api/auth',
});

export const { signIn, signUp, signOut, useSession } = authClient;
