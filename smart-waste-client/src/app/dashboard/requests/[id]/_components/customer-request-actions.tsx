'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CreditCard, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { apiFetch, ApiClientError } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import type { PickupRequest } from '@/lib/types';

const CANCELLABLE = ['REQUESTED', 'APPROVED', 'SCHEDULED'];

export function CustomerRequestActions({
  request,
  refresh,
}: {
  request: PickupRequest;
  refresh: () => Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const canCancel = CANCELLABLE.includes(request.status) && request.paymentStatus !== 'PAID';
  const canPay = request.status === 'AWAITING_PAYMENT' && request.paymentStatus !== 'PAID' && request.paymentStatus !== 'PENDING';

  async function cancel() {
    setBusy(true);
    try {
      await apiFetch(`/requests/${request._id}/cancel`, {
        method: 'POST',
        body: { reason: reason.trim() || undefined },
      });
      toast.success('Request cancelled');
      setReason('');
      await refresh();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not cancel request');
    } finally {
      setBusy(false);
    }
  }

  if (!canCancel && !canPay) return null;

  return (
    <Card className="surface-card border-forest-200 bg-forest-50/50">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-forest-900">Action needed</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {canPay
              ? `Your final invoice of ${formatCurrency(request.finalFee)} is ready for payment via SSLCommerz.`
              : 'You can cancel this request before collection begins.'}
          </p>
          {canCancel && (
            <div className="mt-3 max-w-sm space-y-1.5">
              <Label htmlFor="cancel-reason" className="text-xs">Reason (optional)</Label>
              <Input
                id="cancel-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Why are you cancelling?"
                maxLength={500}
              />
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {canPay && (
            <Button asChild>
              <Link href={`/dashboard/payments?requestId=${request._id}`}>
                <CreditCard className="h-4 w-4" /> Pay {formatCurrency(request.finalFee)}
              </Link>
            </Button>
          )}
          {canCancel && (
            <ConfirmDialog
              trigger={<Button variant="destructive" disabled={busy}><XCircle className="h-4 w-4" /> Cancel request</Button>}
              title="Cancel this pickup request?"
              description="This cannot be undone. Cancellation is only allowed before the operator records collection."
              confirmLabel="Yes, cancel request"
              destructive
              loading={busy}
              onConfirm={cancel}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
