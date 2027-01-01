'use client';

import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Pencil, Plus, Power, Search, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState, ErrorState, PageLoading } from '@/components/shared/states';
import { PaginationBar } from '@/components/shared/pagination';
import { apiFetch, apiList, ApiClientError } from '@/lib/api';
import type { OperatorSummary, PaginationMeta } from '@/lib/types';

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  password: z.string().min(8, 'At least 8 characters').max(128),
  phone: z.string().trim().min(6).max(30).optional().or(z.literal('')),
});
type CreateValues = z.infer<typeof createSchema>;

const editSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
});
type EditValues = z.infer<typeof editSchema>;

export function OperatorManager() {
  const [items, setItems] = useState<OperatorSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<OperatorSummary | null>(null);

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', email: '', password: '', phone: '' },
  });
  const editForm = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', phone: '' },
  });

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiList<OperatorSummary>('/operators', { page, limit: 10, search: debounced || undefined });
      setItems(result.data);
      setMeta(result.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load operators');
    } finally {
      setLoading(false);
    }
  }, [page, debounced]);

  useEffect(() => { void load(); }, [load]);

  async function onCreate(values: CreateValues) {
    setBusy(true);
    try {
      await apiFetch('/operators', {
        method: 'POST',
        body: { ...values, phone: values.phone || undefined },
      });
      toast.success('Operator account created');
      createForm.reset();
      setCreateOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not create operator');
    } finally {
      setBusy(false);
    }
  }

  async function onEdit(values: EditValues) {
    if (!editing) return;
    setBusy(true);
    try {
      await apiFetch(`/operators/${editing._id}`, { method: 'PUT', body: { ...values, phone: values.phone || '' } });
      toast.success('Operator updated');
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not update operator');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(op: OperatorSummary) {
    try {
      await apiFetch(`/operators/${op._id}`, { method: 'PUT', body: { isActive: !op.isActive } });
      toast.success(op.isActive ? 'Operator deactivated' : 'Operator activated');
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not update operator');
    }
  }

  async function deleteOperator(op: OperatorSummary) {
    try {
      await apiFetch(`/operators/${op._id}`, { method: 'DELETE' });
      toast.success('Operator deleted');
      await load();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not delete operator');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search operators…" className="pl-9" />
        </div>
        <Button onClick={() => { createForm.reset(); setCreateOpen(true); }}><UserPlus className="h-4 w-4" /> Create operator</Button>
      </div>

      {loading ? (
        <PageLoading label="Loading operators…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No operators" description="Create operator accounts to receive assigned pickup requests." />
      ) : (
        <Card className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Operator</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Assigned / Active</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((op) => (
                  <tr key={op._id} className="hover:bg-muted/25">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold">{op.name}</p>
                      <p className="text-xs text-muted-foreground">{op.email}</p>
                    </td>
                    <td className="px-4 py-3.5">{op.phone || '—'}</td>
                    <td className="px-4 py-3.5">{op.assignedRequests ?? 0} / <span className="font-semibold text-primary">{op.activeRequests ?? 0}</span></td>
                    <td className="px-4 py-3.5">
                      <Badge variant="outline" className={op.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-stone-100 text-stone-600'}>
                        {op.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => {
                          setEditing(op);
                          editForm.reset({ name: op.name, phone: op.phone || '' });
                        }}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                        <ConfirmDialog
                          trigger={<Button variant="ghost" size="sm"><Power className="h-3.5 w-3.5" /> {op.isActive ? 'Deactivate' : 'Activate'}</Button>}
                          title={op.isActive ? `Deactivate ${op.name}?` : `Activate ${op.name}?`}
                          description={op.isActive
                            ? 'Operators with active assignments cannot be deactivated until those requests are reassigned or completed.'
                            : 'This operator can be assigned new pickup requests.'}
                          confirmLabel={op.isActive ? 'Deactivate' : 'Activate'}
                          onConfirm={() => toggleActive(op)}
                        />
                        {(op.assignedRequests ?? 0) === 0 && (
                          <ConfirmDialog
                            trigger={<Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">Delete</Button>}
                            title={`Delete ${op.name}?`}
                            description="This permanently removes the operator account. It is only allowed when the operator has no assigned requests."
                            confirmLabel="Delete operator"
                            destructive
                            onConfirm={() => deleteOperator(op)}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar meta={meta} onPageChange={setPage} />
        </Card>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create operator account</DialogTitle>
            <DialogDescription>Only administrators can provision operators. The new account can log in immediately with these credentials.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(onCreate)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="op-name">Full name <span className="text-destructive">*</span></Label>
              <Input id="op-name" {...createForm.register('name')} />
              {createForm.formState.errors.name && <p className="text-xs text-destructive">{createForm.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-email">Email <span className="text-destructive">*</span></Label>
              <Input id="op-email" type="email" {...createForm.register('email')} />
              {createForm.formState.errors.email && <p className="text-xs text-destructive">{createForm.formState.errors.email.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-phone">Phone</Label>
              <Input id="op-phone" {...createForm.register('phone')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-password">Temporary password <span className="text-destructive">*</span></Label>
              <Input id="op-password" type="password" autoComplete="new-password" {...createForm.register('password')} />
              {createForm.formState.errors.password && <p className="text-xs text-destructive">{createForm.formState.errors.password.message}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={busy}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} <Plus className="h-4 w-4" /> Create</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit operator</DialogTitle>
            <DialogDescription>Update contact details for {editing?.email}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={editForm.handleSubmit(onEdit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="edit-op-name">Full name</Label>
              <Input id="edit-op-name" {...editForm.register('name')} />
              {editForm.formState.errors.name && <p className="text-xs text-destructive">{editForm.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-op-phone">Phone</Label>
              <Input id="edit-op-phone" {...editForm.register('phone')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
