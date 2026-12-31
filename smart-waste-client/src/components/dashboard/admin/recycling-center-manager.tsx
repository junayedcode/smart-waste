'use client';

import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Pencil, Plus, Power, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState, ErrorState, PageLoading } from '@/components/shared/states';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiFetch, apiList, ApiClientError } from '@/lib/api';
import type { RecyclingCenter } from '@/lib/types';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5).max(300),
  active: z.boolean(),
});

type FormValues = z.infer<typeof schema>;
const EMPTY_VALUES: FormValues = { name: '', city: '', address: '', active: true };

export function RecyclingCenterManager() {
  const [centers, setCenters] = useState<RecyclingCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RecyclingCenter | null>(null);
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_VALUES,
  });

  const loadCenters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiList<RecyclingCenter>('/recycling-centers', {
        limit: 100,
        search: search.trim() || undefined,
        active: activeFilter === 'all' ? undefined : activeFilter,
      });
      setCenters(result.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load recycling centers');
    } finally {
      setLoading(false);
    }
  }, [search, activeFilter]);

  useEffect(() => {
    const timer = setTimeout(() => void loadCenters(), 250);
    return () => clearTimeout(timer);
  }, [loadCenters]);

  function openCreate() {
    setEditing(null);
    reset(EMPTY_VALUES);
    setDialogOpen(true);
  }

  function openEdit(center: RecyclingCenter) {
    setEditing(center);
    reset({ name: center.name, city: center.city, address: center.address, active: center.active });
    setDialogOpen(true);
  }

  async function saveCenter(values: FormValues) {
    setBusy(true);
    try {
      if (editing) {
        await apiFetch(`/recycling-centers/${editing._id}`, { method: 'PUT', body: values });
        toast.success('Recycling center updated');
      } else {
        await apiFetch('/recycling-centers', { method: 'POST', body: values });
        toast.success('Recycling center created');
      }
      setDialogOpen(false);
      await loadCenters();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not save recycling center');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(center: RecyclingCenter) {
    try {
      await apiFetch(`/recycling-centers/${center._id}`, { method: 'PUT', body: { active: !center.active } });
      toast.success(center.active ? 'Recycling center deactivated' : 'Recycling center activated');
      await loadCenters();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not update recycling center');
    }
  }

  async function deleteCenter(center: RecyclingCenter) {
    try {
      await apiFetch(`/recycling-centers/${center._id}`, { method: 'DELETE' });
      toast.success('Recycling center deleted');
      await loadCenters();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not delete recycling center');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search centers or cities…" className="pl-9" />
          </div>
          <Select value={activeFilter} onValueChange={setActiveFilter}>
            <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add recycling center</Button>
      </div>

      {loading ? (
        <PageLoading label="Loading recycling centers…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadCenters()} />
      ) : centers.length === 0 ? (
        <EmptyState title="No recycling centers" description="Add a center so operators can record where materials are processed." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {centers.map((center) => (
            <Card key={center._id} className="surface-card">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{center.name}</h3>
                    <p className="text-xs text-muted-foreground">{center.city}</p>
                  </div>
                  <Badge variant="outline" className={center.active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}>
                    {center.active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{center.address}</p>
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  <Button variant="outline" size="sm" onClick={() => openEdit(center)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <ConfirmDialog
                    trigger={<Button variant="ghost" size="sm"><Power className="h-3.5 w-3.5" /> {center.active ? 'Deactivate' : 'Activate'}</Button>}
                    title={center.active ? `Deactivate ${center.name}?` : `Activate ${center.name}?`}
                    description="Inactive centers cannot be selected for new recycling records. Existing history is retained."
                    confirmLabel={center.active ? 'Deactivate' : 'Activate'}
                    onConfirm={() => toggleActive(center)}
                  />
                  <ConfirmDialog
                    trigger={<Button variant="ghost" size="sm" className="text-destructive"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>}
                    title={`Delete ${center.name}?`}
                    description="A center with recycling history cannot be deleted. Deactivate it to preserve its records."
                    confirmLabel="Delete"
                    destructive
                    onConfirm={() => deleteCenter(center)}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit recycling center' : 'New recycling center'}</DialogTitle>
            <DialogDescription>Only active centers are available to operators when recording recycling.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(saveCenter)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="center-name">Center name <span className="text-destructive">*</span></Label>
                <Input id="center-name" {...register('name')} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="center-city">City <span className="text-destructive">*</span></Label>
                <Input id="center-city" {...register('city')} />
                {errors.city && <p className="text-xs text-destructive">{errors.city.message}</p>}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="center-address">Address <span className="text-destructive">*</span></Label>
              <Input id="center-address" {...register('address')} />
              {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={watch('active') ? 'true' : 'false'} onValueChange={(value) => setValue('active', value === 'true')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Active</SelectItem>
                  <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={busy}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} {editing ? 'Save changes' : 'Create center'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
