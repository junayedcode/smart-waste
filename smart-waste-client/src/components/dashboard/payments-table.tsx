'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CreditCard, Loader2, Search, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PaymentStatusBadge, RequestStatusBadge } from '@/components/shared/status-badge';
import { EmptyState, ErrorState, PageLoading } from '@/components/shared/states';
import { PaginationBar } from '@/components/shared/pagination';
import { apiFetch, apiList, ApiClientError } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import type { PaginationMeta, Payment, PickupRequest } from '@/lib/types';

interface InitiateResponse {
  gatewayPageUrl: string;
  payment: Payment;
}

export function PaymentsTable() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get('requestId');
  const [items, setItems] = useState<Payment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [payable, setPayable] = useState<PickupRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initiating, setInitiating] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadPayable = useCallback(async () => {
    try {
      const result = await apiList<PickupRequest>('/requests', { status: 'AWAITING_PAYMENT', limit: 100 });
      // Allow retry when a previous attempt failed/cancelled (paymentStatus FAILED/UNPAID).
      // Hide only while a session is actively pending or already paid.
      setPayable(result.data.filter((r) => r.paymentStatus !== 'PENDING' && r.paymentStatus !== 'PAID'));
    } catch {
      setPayable([]);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiList<Payment>('/payments', {
        page,
        limit: 10,
        search: debouncedSearch || undefined,
        status: status === 'all' ? undefined : status,
      });
      setItems(result.data);
      setMeta(result.meta);
      await loadPayable();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not load payments');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, loadPayable]);

  useEffect(() => { void load(); }, [load]);

  async function initiate(requestId: string) {
    setInitiating(requestId);
    try {
      const result = await apiFetch<InitiateResponse>('/payments/initiate', {
        method: 'POST',
        body: { requestId },
      });
      window.location.assign(result.gatewayPageUrl);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not start payment');
      await loadPayable();
    } finally {
      setInitiating(null);
    }
  }

  return (
    <div className="space-y-6">
      {payable.length > 0 && (
        <Card className="surface-card border-orange-200 bg-orange-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><CreditCard className="h-4 w-4 text-orange-700" /> Ready to pay</CardTitle>
            <CardDescription>Final amounts calculated from verified collection weights. Payments go through SSLCommerz.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {payable.map((r) => (
              <div
                key={r._id}
                className={`flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between ${highlightId === r._id ? 'border-orange-400 ring-2 ring-orange-200' : ''}`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/dashboard/requests/${r._id}`} className="font-semibold text-primary hover:underline">{r.requestNumber}</Link>
                    <RequestStatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {r.items.map((i) => `${i.categoryName}: ${i.actualKg ?? 0} kg × ${formatCurrency(i.pricePerKg)}`).join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-display text-xl font-semibold">{formatCurrency(r.finalFee)}</p>
                  <Button size="sm" onClick={() => void initiate(r._id)} disabled={initiating === r._id}>
                    {initiating === r._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                    {initiating === r._id ? 'Redirecting…' : 'Pay now'}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="surface-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search transaction or request…" className="pl-9" />
          </div>
          <div className="flex items-center gap-2">
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Payment status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payments</SelectItem>
                <SelectItem value="UNPAID">Unpaid</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>Refresh</Button>
          </div>
        </div>

        {loading ? (
          <PageLoading label="Loading payments…" />
        ) : error ? (
          <div className="p-6"><ErrorState message={error} onRetry={() => void load()} /></div>
        ) : items.length === 0 ? (
          <div className="p-6"><EmptyState title="No payment records" description="Attempted SSLCommerz payments will appear here." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Transaction</th>
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Paid at</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((p) => (
                  <tr key={p._id} className="hover:bg-muted/25">
                    <td className="px-4 py-3.5">
                      <p className="font-medium">{p.transactionId}</p>
                      <p className="text-xs text-muted-foreground">Attempt #{p.attemptNumber} · {p.gateway}</p>
                    </td>
                    <td className="px-4 py-3.5 font-semibold">{p.requestNumber}</td>
                    <td className="px-4 py-3.5 font-semibold">{formatCurrency(p.amount)} {p.currency}</td>
                    <td className="px-4 py-3.5"><PaymentStatusBadge status={p.status} /></td>
                    <td className="px-4 py-3.5">{formatDate(p.createdAt, true)}</td>
                    <td className="px-4 py-3.5">{p.paidAt ? formatDate(p.paidAt, true) : '—'}</td>
                    <td className="px-4 py-3.5 text-right">
                      <Button asChild variant="ghost" size="sm"><Link href={`/dashboard/payments/${p._id}`}>Open <ExternalLink className="h-3.5 w-3.5" /></Link></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar meta={meta} onPageChange={setPage} />
      </Card>
    </div>
  );
}
