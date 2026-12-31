'use client';

import { useState } from 'react';
import { CreditCard, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiFetch, ApiClientError } from '@/lib/api';
import type { Payment } from '@/lib/types';

export function PaymentRetryButton({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  const [busy, setBusy] = useState(false);

  async function retry() {
    setBusy(true);
    try {
      const result = await apiFetch<{ gatewayPageUrl: string }>('/payments/initiate', {
        method: 'POST',
        body: { requestId: payment.requestId },
      });
      window.location.assign(result.gatewayPageUrl);
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not start a new payment attempt');
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button size="sm" onClick={() => void retry()} disabled={busy}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />} Retry payment
    </Button>
  );
}
