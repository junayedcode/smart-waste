'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';
import type { AuthConfig, Role, User } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthShell } from '@/components/public/auth-shell';
import { Suspense } from 'react';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type LoginValues = z.infer<typeof loginSchema>;

function homeForRole(role: Role) {
  return role === 'admin' ? '/admin/dashboard' : role === 'operator' ? '/operator/dashboard' : '/dashboard';
}

function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const redirectParam = searchParams.get('redirect');
  const safeRedirect = redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//') ? redirectParam : null;

  async function onValid(values: LoginValues) {
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      });
      if (result.error) {
        setFormError(result.error.message || 'Invalid email or password');
        return;
      }
      const user = await apiFetch<User>('/me');
      toast.success(`Welcome back, ${user.name}`);
      router.push(safeRedirect || homeForRole(user.role));
      router.refresh();
    } catch {
      setFormError('Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function signInGoogle() {
    setGoogleLoading(true);
    setFormError(null);
    try {
      const result = await authClient.signIn.social({ provider: 'google', callbackURL: '/auth/callback' });
      if (result.error) setFormError(result.error.message || 'Google sign-in failed');
    } catch {
      setFormError('Google sign-in is unavailable right now.');
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage pickups, payments and recycling."
      switchHref="/register"
      switchText="New to VerdantWaste?"
    >
      <form onSubmit={handleSubmit(onValid)} className="space-y-4" noValidate>
        {formError && (
          <div className="rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">
            {formError}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="current-password" placeholder="••••••••" {...register('password')} />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={submitting || googleLoading}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Log in
        </Button>

        {googleEnabled && (
          <>
            <div className="relative py-1 text-center text-xs uppercase text-muted-foreground">
              <span className="relative z-10 bg-background px-3">or</span>
              <span className="absolute left-0 top-1/2 h-px w-full bg-border" />
            </div>
            <Button type="button" variant="outline" className="w-full" onClick={() => void signInGoogle()} disabled={submitting || googleLoading}>
              {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {googleLoading ? 'Connecting to Google…' : 'Continue with Google'}
            </Button>
          </>
        )}

        <p className="pt-2 text-center text-xs text-muted-foreground">
          Operator and admin accounts are provisioned by an administrator.
        </p>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  const [googleEnabled, setGoogleEnabled] = useState(false);
  useEffect(() => {
    apiFetch<AuthConfig>('/config/auth')
      .then((config) => setGoogleEnabled(config.googleEnabled))
      .catch(() => setGoogleEnabled(false));
  }, []);
  return (
    <Suspense fallback={null}>
      <LoginForm googleEnabled={googleEnabled} />
    </Suspense>
  );
}
