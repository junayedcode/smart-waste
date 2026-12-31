'use client';

import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Pencil, Plus, Search, Trash2, Power } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageUploader } from '@/components/shared/image-uploader';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState, ErrorState, PageLoading } from '@/components/shared/states';
import { apiFetch, apiList, ApiClientError } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import type { Category } from '@/lib/types';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(1000),
  pricePerKg: z.number({ error: 'Enter a valid rate' }).min(0).max(100000),
  image: z.string().refine(
    (v) => /^https?:\/\//.test(v) || /^\/images\/[a-zA-Z0-9._-]+\.(svg|png|jpe?g|webp)$/.test(v),
    'Upload an image or choose a valid local /images asset'
  ),
  active: z.boolean(),
  acceptedItems: z.string(),
});
type Values = z.infer<typeof schema>;

const EMPTY: Values = { name: '', description: '', pricePerKg: 0, image: '', active: true, acceptedItems: '' };

export function CategoryManager() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiList<Category>('/categories', {
        limit: 100,
        search: search.trim() || undefined,
        active: activeFilter === 'all' ? undefined : activeFilter,
      });
      setItems(result.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load categories');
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

  function openEdit(cat: Category) {
    setEditing(cat);
    reset({
      name: cat.name,
      description: cat.description,
      pricePerKg: cat.pricePerKg,
      image: cat.image,
      active: cat.active,
      acceptedItems: cat.acceptedItems?.join(', ') || '',
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: Values) {
    setBusy(true);
    try {
      const body = {
        name: values.name,
        description: values.description,
        pricePerKg: Number(values.pricePerKg),
        image: values.image,
        active: values.active,
        acceptedItems: values.acceptedItems
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editing) {
        await apiFetch(`/categories/${editing._id}`, { method: 'PUT', body });
        toast.success('Category updated');
      } else {
        await apiFetch('/categories', { method: 'POST', body });
        toast.success('Category created');
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not save category');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(cat: Category) {
    try {
      await apiFetch(`/categories/${cat._id}`, { method: 'PUT', body: { active: !cat.active } });
      toast.success(cat.active ? 'Category deactivated' : 'Category activated');
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not update category');
    }
  }

  async function remove(cat: Category) {
    try {
      await apiFetch(`/categories/${cat._id}`, { method: 'DELETE' });
      toast.success('Category deleted');
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not delete category');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories…" className="pl-9" />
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
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add category</Button>
      </div>

      {loading ? (
        <PageLoading label="Loading categories…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No categories" description="Add a waste category to start accepting pickups." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((cat) => (
            <Card key={cat._id} className="surface-card overflow-hidden">
              <div className="relative h-32 bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cat.image} alt={cat.name} className="h-full w-full object-cover" />
                <Badge variant="outline" className={`absolute right-3 top-3 ${cat.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-stone-100 text-stone-600'}`}>
                  {cat.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{cat.name}</h3>
                    <p className="text-sm font-semibold text-primary">{formatCurrency(cat.pricePerKg)} / kg</p>
                  </div>
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">{cat.description}</p>
                {cat.acceptedItems?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {cat.acceptedItems.slice(0, 4).map((item) => <Badge key={item} variant="secondary" className="text-[10px]">{item}</Badge>)}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  <Button variant="outline" size="sm" onClick={() => openEdit(cat)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <ConfirmDialog
                    trigger={<Button variant="ghost" size="sm"><Power className="h-3.5 w-3.5" /> {cat.active ? 'Deactivate' : 'Activate'}</Button>}
                    title={cat.active ? `Deactivate ${cat.name}?` : `Activate ${cat.name}?`}
                    description={cat.active
                      ? 'Inactive categories are hidden from new pickup requests while existing request prices remain unchanged.'
                      : 'This category will become available for new pickup requests.'}
                    confirmLabel={cat.active ? 'Deactivate' : 'Activate'}
                    onConfirm={() => toggleActive(cat)}
                  />
                  <ConfirmDialog
                    trigger={<Button variant="ghost" size="sm" className="text-destructive"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>}
                    title={`Delete ${cat.name}?`}
                    description="Permanently deletes the category. Deactivate instead if it appears in request history."
                    confirmLabel="Delete"
                    destructive
                    onConfirm={() => remove(cat)}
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
            <DialogTitle>{editing ? 'Edit category' : 'New waste category'}</DialogTitle>
            <DialogDescription>Saved per-kilogram rates are snapshotted on each pickup request.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Name <span className="text-destructive">*</span></Label>
              <Input id="cat-name" {...register('name')} placeholder="e.g. Cardboard & Paper" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description <span className="text-destructive">*</span></Label>
              <Textarea id="cat-desc" rows={3} {...register('description')} placeholder="Describe what this stream covers…" />
              {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-price">Price per kg (৳) <span className="text-destructive">*</span></Label>
                <Input id="cat-price" type="number" step="0.01" min="0" {...register('pricePerKg', { valueAsNumber: true })} />
                {errors.pricePerKg && <p className="text-xs text-destructive">{errors.pricePerKg.message}</p>}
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
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-items">Accepted items <span className="font-normal text-muted-foreground">(comma-separated)</span></Label>
              <Input id="cat-items" {...register('acceptedItems')} placeholder="Newspapers, Cartons, Office paper" />
            </div>
            <ImageUploader
              type="categories"
              label="Category image"
              required
              hint="Uploaded to Cloudinary (JPG, PNG or WEBP up to 5 MB)"
              value={watch('image')}
              onChange={(url) => setValue('image', url, { shouldValidate: true })}
            />
            {errors.image && <p className="text-xs text-destructive">{errors.image.message}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={busy}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} {editing ? 'Save changes' : 'Create category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
