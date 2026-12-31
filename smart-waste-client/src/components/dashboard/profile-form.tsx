'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ImageUploader } from '@/components/shared/image-uploader';
import { apiFetch, ApiClientError } from '@/lib/api';
import type { User } from '@/lib/types';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(100),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  image: z.string().optional().or(z.literal('')),
});
type Values = z.infer<typeof schema>;

export function ProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, phone: user.phone || '', image: user.image || '' },
  });

  async function onSubmit(values: Values) {
    setSaving(true);
    try {
      await apiFetch<User>('/me/profile', {
        method: 'PATCH',
        body: {
          name: values.name,
          phone: values.phone || '',
          image: values.image || '',
        },
      });
      toast.success('Profile updated');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not update profile');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card className="surface-card max-w-2xl">
        <CardHeader>
          <CardTitle>Personal information</CardTitle>
          <CardDescription>Your email and role are managed by the platform and cannot be changed here.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input value={user.email} disabled />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Input value={user.role} disabled className="capitalize" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Full name <span className="text-destructive">*</span></Label>
            <Input id="name" {...register('name')} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" autoComplete="tel" placeholder="+880 1XXX-XXXXXX" {...register('phone')} />
            {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
          </div>
          <ImageUploader
            type="profiles"
            label="Profile photo"
            value={watch('image')}
            onChange={(url) => setValue('image', url)}
          />
        </CardContent>
      </Card>
      <div>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
        </Button>
      </div>
    </form>
  );
}
