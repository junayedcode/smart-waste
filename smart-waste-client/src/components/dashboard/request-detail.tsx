'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Recycle,
  User,
  Wallet,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RequestStatusBadge, PaymentStatusBadge } from '@/components/shared/status-badge';
import { apiFetch } from '@/lib/api';
import { formatCurrency, formatDate, formatWeight, REQUEST_STATUS_META } from '@/lib/format';
import type { PickupRequest, Role } from '@/lib/types';
import { cn } from '@/lib/utils';

const MAIN_STEPS = ['REQUESTED', 'APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'] as const;

function WorkflowProgress({ status }: { status: PickupRequest['status'] }) {
  if (status === 'REJECTED' || status === 'CANCELLED') {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-sm text-rose-800">
        This request is <span className="font-semibold">{REQUEST_STATUS_META[status].label}</span>.
        {status === 'REJECTED' && ' You can submit a new pickup request at any time.'}
      </div>
    );
  }
  const currentIndex = MAIN_STEPS.indexOf(status as typeof MAIN_STEPS[number]);
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex min-w-[640px] items-center gap-1">
        {MAIN_STEPS.map((step, index) => {
          const done = currentIndex > index;
          const current = currentIndex === index;
          return (
            <div key={step} className="flex flex-1 items-center gap-1">
              <div className="flex flex-1 flex-col items-center gap-1.5 text-center">
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold',
                    current
                      ? 'border-primary bg-primary text-primary-foreground'
                      : done
                        ? 'border-forest-300 bg-forest-100 text-forest-800'
                        : 'border-border bg-muted text-muted-foreground'
                  )}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                </span>
                <span className={cn('text-[10px] font-medium leading-tight', current ? 'text-primary' : 'text-muted-foreground')}>
                  {REQUEST_STATUS_META[step].short}
                </span>
              </div>
              {index < MAIN_STEPS.length - 1 && (
                <span className={cn('mb-4 h-0.5 w-4 shrink-0', done ? 'bg-forest-400' : 'bg-border')} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RequestDetail({
  initialRequest,
  role,
  backHref,
  actions,
}: {
  initialRequest: PickupRequest;
  role: Role;
  backHref: string;
  actions?: (request: PickupRequest, refresh: () => Promise<void>) => React.ReactNode;
}) {
  const [request, setRequest] = useState<PickupRequest>(initialRequest);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const updated = await apiFetch<PickupRequest>(`/requests/${initialRequest._id}`);
      setRequest(updated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not refresh request');
    } finally {
      setRefreshing(false);
    }
  }, [initialRequest._id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href={backHref}><ArrowLeft className="h-4 w-4" /> Back to requests</Link>
        </Button>
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing}>
          <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} /> Refresh
        </Button>
      </div>

      <Card className="surface-card">
        <CardContent className="space-y-5 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="eyebrow">Pickup request</p>
              <h1 className="mt-1 font-display text-2xl font-semibold">{request.requestNumber}</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Submitted {formatDate(request.createdAt, true)} · {request.areaSnapshot.name}, {request.areaSnapshot.city}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RequestStatusBadge status={request.status} />
              <PaymentStatusBadge status={request.paymentStatus} />
            </div>
          </div>
          <WorkflowProgress status={request.status} />
          {(request.rejectionReason || request.cancellationReason) && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <span className="font-semibold">{request.status === 'REJECTED' ? 'Rejection reason' : 'Cancellation reason'}: </span>
              {request.rejectionReason || request.cancellationReason}
            </div>
          )}
        </CardContent>
      </Card>

      {actions && <div>{actions(request, refresh)}</div>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card className="surface-card">
            <CardHeader>
              <CardTitle className="text-base">Materials & weights</CardTitle>
              <CardDescription>Prices are snapshotted at request creation and used for the final invoice.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-2.5 pr-3">Category</th>
                    <th className="px-3 py-2.5 text-right">Rate / kg</th>
                    <th className="px-3 py-2.5 text-right">Est. kg</th>
                    <th className="px-3 py-2.5 text-right">Actual kg</th>
                    <th className="px-3 py-2.5 text-right">Recyclable</th>
                    <th className="px-3 py-2.5 text-right">Non-recyclable</th>
                    <th className="py-2.5 pl-3 text-right">Processed</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {request.items.map((item) => (
                    <tr key={item._id}>
                      <td className="py-3 pr-3 font-medium">{item.categoryName}</td>
                      <td className="px-3 py-3 text-right">{formatCurrency(item.pricePerKg)}</td>
                      <td className="px-3 py-3 text-right">{formatWeight(item.estimatedKg)}</td>
                      <td className="px-3 py-3 text-right font-semibold">{item.actualKg != null ? formatWeight(item.actualKg) : '—'}</td>
                      <td className="px-3 py-3 text-right">{item.recyclableKg != null ? formatWeight(item.recyclableKg) : '—'}</td>
                      <td className="px-3 py-3 text-right">{item.nonRecyclableKg != null ? formatWeight(item.nonRecyclableKg) : '—'}</td>
                      <td className="py-3 pl-3 text-right">{item.processed ? <CheckCircle2 className="ml-auto h-4 w-4 text-primary" /> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {(request.proofImageUrl || request.wasteImageUrl) && (
            <Card className="surface-card">
              <CardHeader><CardTitle className="text-base">Collection evidence</CardTitle></CardHeader>
              <CardContent className="flex flex-wrap gap-5">
                {request.wasteImageUrl && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer photo</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={request.wasteImageUrl} alt="Customer waste" className="h-40 w-56 rounded-lg border object-cover" />
                  </div>
                )}
                {request.proofImageUrl && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Collection proof</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={request.proofImageUrl} alt="Collection proof" className="h-40 w-56 rounded-lg border object-cover" />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="surface-card">
            <CardHeader><CardTitle className="text-base">Status timeline</CardTitle></CardHeader>
            <CardContent>
              <ol className="relative space-y-5 border-l pl-5">
                {[...request.timeline].reverse().map((entry, idx) => (
                  <li key={`${entry.at}-${idx}`} className="relative">
                    <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{REQUEST_STATUS_META[entry.status]?.label || entry.status}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(entry.at, true)}</p>
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">{entry.note}</p>
                    {entry.actorRole && <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted-foreground/75">by {entry.actorRole}</p>}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <Card className="surface-card">
            <CardHeader><CardTitle className="text-base">Fee summary</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Estimated fee</span>
                <span className="font-semibold">{formatCurrency(request.estimatedFee)}</span>
              </div>
              <div className="flex items-center justify-between border-t pt-3">
                <span className="flex items-center gap-1.5 font-medium"><Wallet className="h-4 w-4 text-primary" /> Final fee</span>
                <span className="font-display text-xl font-semibold text-forest-900">{formatCurrency(request.finalFee)}</span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {request.finalFee != null
                  ? 'Calculated by the server using actual collected weight and saved category rates.'
                  : 'Calculated after your waste is weighed at collection.'}
              </p>
              {request.paidAt && <p className="text-xs font-medium text-emerald-700">Paid on {formatDate(request.paidAt, true)}</p>}
            </CardContent>
          </Card>

          <Card className="surface-card">
            <CardHeader><CardTitle className="text-base">Pickup details</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">{request.address.street}</p>
                  <p className="text-muted-foreground">{request.address.landmark && `${request.address.landmark} · `}{request.address.city}</p>
                  <p className="text-xs text-muted-foreground">{request.areaSnapshot.name} service area</p>
                </div>
              </div>
              <div className="flex gap-3">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">{formatDate(request.preferredDate)} · {request.preferredTimeSlot}</p>
                  {request.scheduledPickupAt && (
                    <p className="text-xs text-muted-foreground">Scheduled: {formatDate(request.scheduledPickupAt, true)}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-3">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">{request.customerName}</p>
                  <p className="text-xs text-muted-foreground">{request.customerEmail}</p>
                  {role !== 'customer' && request.assignedOperatorName && (
                    <p className="mt-1 text-xs text-muted-foreground">Operator: {request.assignedOperatorName}</p>
                  )}
                </div>
              </div>
              {request.instructions && (
                <div className="rounded-lg bg-muted/40 p-3 text-xs">
                  <p className="font-semibold uppercase tracking-wider text-muted-foreground">Instructions</p>
                  <p className="mt-1">{request.instructions}</p>
                </div>
              )}
              {request.collectionNotes && (
                <div className="rounded-lg bg-amber-50/70 p-3 text-xs text-amber-950">
                  <p className="font-semibold uppercase tracking-wider">Collection notes</p>
                  <p className="mt-1">{request.collectionNotes}</p>
                </div>
              )}
              {request.recyclingNotes && (
                <div className="rounded-lg bg-forest-50 p-3 text-xs text-forest-900">
                  <p className="flex items-center gap-1 font-semibold uppercase tracking-wider"><Recycle className="h-3.5 w-3.5" /> Recycling notes</p>
                  <p className="mt-1">{request.recyclingNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
