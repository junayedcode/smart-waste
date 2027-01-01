'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RequestStatusBadge, PaymentStatusBadge } from '@/components/shared/status-badge';
import { EmptyState, ErrorState, PageLoading } from '@/components/shared/states';
import { PaginationBar } from '@/components/shared/pagination';
import { apiList, ApiClientError } from '@/lib/api';
import { formatCurrency, formatDate, formatWeight, REQUEST_STATUS_META } from '@/lib/format';
import type { PaginationMeta, PickupRequest, Role } from '@/lib/types';

const STATUS_OPTIONS = Object.entries(REQUEST_STATUS_META).map(([value, meta]) => ({
  value,
  label: meta.label,
}));

function detailHref(role: Role, id: string) {
  return role === 'customer'
    ? `/dashboard/requests/${id}`
    : role === 'operator'
      ? `/operator/requests/${id}`
      : `/admin/requests/${id}`;
}

export function RequestsTable({
  role,
  defaultStatus,
  showCustomer = false,
  showOperator = false,
}: {
  role: Role;
  defaultStatus?: string;
  showCustomer?: boolean;
  showOperator?: boolean;
}) {
  const [items, setItems] = useState<PickupRequest[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState(defaultStatus || 'all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [sort, setSort] = useState('-createdAt');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiList<PickupRequest>('/requests', {
        page,
        limit: 10,
        sort,
        search: debouncedSearch || undefined,
        status: status === 'all' ? undefined : status,
        paymentStatus: paymentStatus === 'all' ? undefined : paymentStatus,
      });
      setItems(result.data);
      setMeta(result.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load pickup requests');
    } finally {
      setLoading(false);
    }
  }, [page, sort, debouncedSearch, status, paymentStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card className="surface-card overflow-hidden">
      <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search request number, customer, area…"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
            <SelectTrigger className="w-[165px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={paymentStatus} onValueChange={(v) => { setPaymentStatus(v); setPage(1); }}>
            <SelectTrigger className="w-[150px]"><SelectValue placeholder="Payment" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All payments</SelectItem>
              <SelectItem value="UNPAID">Unpaid</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => { setSort(v); setPage(1); }}>
            <SelectTrigger className="w-[165px]"><SelectValue placeholder="Sort" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="-createdAt">Newest first</SelectItem>
              <SelectItem value="createdAt">Oldest first</SelectItem>
              <SelectItem value="-preferredDate">Preferred date ↓</SelectItem>
              <SelectItem value="preferredDate">Preferred date ↑</SelectItem>
              <SelectItem value="-estimatedFee">Highest fee</SelectItem>
              <SelectItem value="estimatedFee">Lowest fee</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>Refresh</Button>
        </div>
      </div>

      {loading ? (
        <PageLoading label="Loading requests…" />
      ) : error ? (
        <div className="p-6"><ErrorState message={error} onRetry={() => void load()} /></div>
      ) : items.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No matching requests"
            description={defaultStatus || debouncedSearch || status !== 'all' ? 'Try adjusting your filters.' : 'Requests will appear here once created.'}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Request</th>
                {showCustomer && <th className="px-4 py-3">Customer</th>}
                <th className="px-4 py-3">Materials</th>
                <th className="px-4 py-3">Preferred pickup</th>
                {showOperator && <th className="px-4 py-3">Operator</th>}
                <th className="px-4 py-3">Fee</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">{role === 'admin' ? 'Action' : 'Details'}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((r) => (
                <tr key={r._id} className="transition-colors hover:bg-muted/25">
                  <td className="px-4 py-3.5">
                    <Link href={detailHref(role, r._id)} className="font-semibold text-primary hover:underline">
                      {r.requestNumber}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(r.createdAt)} · {r.areaSnapshot.name}</p>
                  </td>
                  {showCustomer && (
                    <td className="px-4 py-3.5">
                      <p className="font-medium">{r.customerName}</p>
                      <p className="text-xs text-muted-foreground">{r.customerEmail}</p>
                    </td>
                  )}
                  <td className="px-4 py-3.5">
                    <p className="max-w-[220px] truncate">{r.items.map((i) => `${i.categoryName} (${i.estimatedKg} kg)`).join(', ')}</p>
                    <p className="text-xs text-muted-foreground">
                      Estimated {formatWeight(r.items.reduce((total, item) => total + item.estimatedKg, 0))}
                    </p>
                    {r.items.some((item) => item.actualKg != null) && (
                      <p className="text-xs font-medium text-forest-800">
                        Final {formatWeight(r.items.reduce((total, item) => total + (item.actualKg ?? 0), 0))}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <p>{formatDate(r.preferredDate)}</p>
                    <p className="text-xs text-muted-foreground">{r.preferredTimeSlot}</p>
                  </td>
                  {showOperator && (
                    <td className="px-4 py-3.5">{r.assignedOperatorName || <span className="text-muted-foreground">Unassigned</span>}</td>
                  )}
                  <td className="px-4 py-3.5 font-semibold">{formatCurrency(r.finalFee ?? r.estimatedFee)}</td>
                  <td className="px-4 py-3.5"><RequestStatusBadge status={r.status} /></td>
                  <td className="px-4 py-3.5"><PaymentStatusBadge status={r.paymentStatus} /></td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex justify-end gap-2">
                      {role === 'admin' && r.status === 'REQUESTED' && (
                        <Button asChild size="sm" variant="outline">
                          <Link href={detailHref(role, r._id)}>Review</Link>
                        </Button>
                      )}
                      <Button asChild variant="ghost" size="sm">
                        <Link href={detailHref(role, r._id)}>
                          Open <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PaginationBar meta={meta} onPageChange={setPage} />
    </Card>
  );
}
