'use client';

import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Pencil, Plus, Power, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState, ErrorState, PageLoading } from '@/components/shared/states';
import { apiFetch, apiList, ApiClientError } from '@/lib/api';
import type { ServiceArea } from '@/lib/types';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(500),
  postalCodes: z.string(),
  active: z.boolean(),
});
type Values = z.infer<typeof schema>;

const EMPTY: Values = { name: '', city: '', description: '', postalCodes: '', active: true };

export function AreaManager() {
  const [items, setItems] = useState<ServiceArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceArea | null>(null);
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiList<ServiceArea>('/areas', {
        limit: 100,
        search: search.trim() || undefined,
        active: activeFilter === 'all' ? undefined : activeFilter,
      });
      setItems(result.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load service areas');
    } finally {
      setLoading(false);
    }
  }, [search, activeFilter]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    reset(EMPTY);
    setDialogOpen(true);
  }

  function openEdit(area: ServiceArea) {
    setEditing(area);
    reset({
      name: area.name,
      city: area.city,
      description: area.description,
      postalCodes: area.postalCodes?.join(', ') || '',
      active: area.active,
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: Values) {
    setBusy(true);
    try {
      const body = {
        name: values.name,
        city: values.city,
        description: values.description,
        postalCodes: values.postalCodes.split(',').map((s) => s.trim()).filter(Boolean),
        active: values.active,
      };
      if (editing) {
        await apiFetch(`/areas/${editing._id}`, { method: 'PUT', body });
        toast.success('Service area updated');
      } else {
        await apiFetch('/areas', { method: 'POST', body });
        toast.success('Service area created');
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not save service area');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(area: ServiceArea) {
    try {
      await apiFetch(`/areas/${area._id}`, { method: 'PUT', body: { active: !area.active } });
      toast.success(area.active ? 'Service area deactivated' : 'Service area activated');
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not update service area');
    }
  }

  async function remove(area: ServiceArea) {
    try {
      await apiFetch(`/areas/${area._id}`, { method: 'DELETE' });
      toast.success('Service area deleted');
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not delete service area');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search areas or cities…" className="pl-9" />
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
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add service area</Button>
      </div>

      {loading ? (
        <PageLoading label="Loading service areas…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No service areas" description="Add an active service area before customers can request pickups." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((area) => (
            <Card key={area._id} className="surface-card">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{area.name}</h3>
                    <p className="text-xs text-muted-foreground">{area.city}</p>
                  </div>
                  <Badge variant="outline" className={area.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-stone-100 text-stone-600'}>
                    {area.active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{area.description}</p>
                {area.postalCodes?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {area.postalCodes.map((code) => <Badge key={code} variant="secondary" className="text-[10px]">{code}</Badge>)}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  <Button variant="outline" size="sm" onClick={() => openEdit(area)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <ConfirmDialog
                    trigger={<Button variant="ghost" size="sm"><Power className="h-3.5 w-3.5" /> {area.active ? 'Deactivate' : 'Activate'}</Button>}
                    title={area.active ? `Deactivate ${area.name}?` : `Activate ${area.name}?`}
                    description="Inactive areas are hidden from new pickup requests while past requests keep their snapshot."
                    confirmLabel={area.active ? 'Deactivate' : 'Activate'}
                    onConfirm={() => toggleActive(area)}
                  />
                  <ConfirmDialog
                    trigger={<Button variant="ghost" size="sm" className="text-destructive"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>}
                    title={`Delete ${area.name}?`}
                    description="Deactivate instead if this area appears in request history."
                    confirmLabel="Delete"
                    destructive
                    onConfirm={() => remove(area)}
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
            <DialogTitle>{editing ? 'Edit service area' : 'New service area'}</DialogTitle>
            <DialogDescription>Only active areas are selectable when customers request a pickup.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="area-name">Area name <span className="text-destructive">*</span></Label>
                <Input id="area-name" {...register('name')} placeholder="e.g. Dhanmondi" />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="area-city">City <span className="text-destructive">*</span></Label>
                <Input id="area-city" {...register('city')} placeholder="e.g. Dhaka" />
                {errors.city && <p className="text-xs text-destructive">{errors.city.message}</p>}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="area-desc">Description <span className="text-destructive">*</span></Label>
              <Textarea id="area-desc" rows={3} {...register('description')} placeholder="Coverage details…" />
              {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="area-postal">Postal codes <span className="font-normal text-muted-foreground">(comma-separated)</span></Label>
              <Input id="area-postal" {...register('postalCodes')} placeholder="1205, 1209" />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={watch('active') ? 'true' : 'false'} onValueChange={(v) => setValue('active', v === 'true')}>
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
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} {editing ? 'Save changes' : 'Create area'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
