'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import type { Role, User } from '@/lib/types';
import { PageLoading, ErrorState } from '@/components/shared/states';

function homeForRole(role: Role) {
  return role === 'admin' ? '/admin/dashboard' : role === 'operator' ? '/operator/dashboard' : '/dashboard';
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const attempt = async () => {
      const params = new URLSearchParams(window.location.search);
      const oauthError = params.get('error');
      if (oauthError) {
        if (active) {
          setError(
            oauthError === 'access_denied'
              ? 'Google sign-in was cancelled. You can try again when you are ready.'
              : 'Google sign-in could not be completed. Please try again.'
          );
        }
        return;
      }

      for (let i = 0; i < 8; i++) {
        try {
          const user = await apiFetch<User>('/me');
          if (active) {
            router.replace(homeForRole(user.role));
            router.refresh();
          }
          return;
        } catch {
          await new Promise((r) => setTimeout(r, 300));
        }
      }
      if (active) setError('We could not confirm your sign-in session. Please try logging in again.');
    };
    void attempt();
    return () => { active = false; };
  }, [router]);

  return (
    <div className="container flex min-h-[60vh] max-w-lg flex-col justify-center">
      {error ? <ErrorState message={error} /> : <PageLoading label="Completing sign-in…" />}
    </div>
  );
}
