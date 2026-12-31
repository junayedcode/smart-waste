'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';
import type { AuthConfig } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthShell } from '@/components/public/auth-shell';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(100),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().trim().min(6, 'Enter a valid phone number').max(30).optional().or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});
type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  useEffect(() => {
    apiFetch<AuthConfig>('/config/auth')
      .then((config) => setGoogleEnabled(config.googleEnabled))
      .catch(() => setGoogleEnabled(false));
  }, []);

  async function onValid(values: RegisterValues) {
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        ...(values.phone ? { phone: values.phone } : {}),
      });
      if (result.error) {
        setFormError(result.error.message || 'Could not create your account');
        return;
      }
      toast.success('Account created! Welcome to VerdantWaste.');
      router.push('/dashboard');
      router.refresh();
    } catch {
      setFormError('Unable to create your account right now. Please try again.');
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
      title="Create your account"
      subtitle="Public registration is for customers. Roles are assigned server-side and cannot be changed by users."
      switchHref="/login"
      switchText="Already have an account?"
    >
      <form onSubmit={handleSubmit(onValid)} className="space-y-4" noValidate>
        {formError && (
          <div className="rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">
            {formError}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" autoComplete="name" placeholder="Your name" {...register('name')} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input id="phone" autoComplete="tel" placeholder="+880 1XXX-XXXXXX" {...register('phone')} />
          {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" {...register('password')} />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input id="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat your password" {...register('confirmPassword')} />
          {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={submitting || googleLoading}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Create customer account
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
      </form>
    </AuthShell>
  );
}
