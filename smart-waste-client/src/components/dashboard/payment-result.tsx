'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, XCircle, AlertTriangle, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { apiFetch, ApiClientError } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import type { Payment } from '@/lib/types';

export function PaymentResult({ type }: { type: 'success' | 'failed' | 'cancelled' }) {
  const params = useSearchParams();
  const tranId = params.get('tran_id');
  const valId = params.get('val_id');
  const reason = params.get('reason');
  const [state, setState] = useState<'working' | 'done' | 'error'>('working');
  const [message, setMessage] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const ran = useRef(false);

  const process = useCallback(async () => {
    if (!tranId) {
      setState('error');
      setMessage('No transaction identifier was returned by the payment gateway.');
      return;
    }
    setState('working');
    try {
      // Never trust the browser return page. Always confirm server-side with SSLCommerz.
      // For success we pass val_id when present; on localhost (no IPN) the server falls
      // back to merchant transaction query by tran_id.
      const endpoint = type === 'success' ? '/payments/verify' : '/payments/failed';
      const result = await apiFetch<Payment | null>(endpoint, {
        method: 'POST',
        body: { tran_id: tranId, ...(valId ? { val_id: valId } : {}), reason: reason || (type === 'cancelled' ? 'Payment cancelled by customer' : 'Payment failed') },
      });
      setPayment(result);
      if (type === 'success' && result?.status !== 'PAID') {
        setState('error');
        setMessage(result?.status === 'FAILED' ? 'Gateway did not confirm this payment. You can retry.' : 'Payment is not confirmed yet. Please refresh/try verification again.');
        return;
      }
      if (type !== 'success' && result?.status === 'PAID') {
        // Gateway actually confirmed it (e.g. user hit cancel but payment succeeded).
        setState('done');
        return;
      }
      setState('done');
    } catch (err) {
      setState('error');
      setMessage(err instanceof ApiClientError ? err.message : 'Could not confirm your payment status.');
    }
  }, [tranId, valId, reason, type]);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    void process();
  }, [process]);

  const Icon = type === 'success' ? CheckCircle2 : type === 'cancelled' ? AlertTriangle : XCircle;
  const title =
    state === 'working'
      ? 'Confirming your payment with SSLCommerz…'
      : type === 'success'
        ? 'Payment verified'
        : type === 'cancelled'
          ? 'Payment cancelled'
          : 'Payment could not be completed';

  return (
    <Card className="surface-card mx-auto max-w-xl">
      <CardContent className="flex flex-col items-center px-6 py-12 text-center">
        {state === 'working' ? (
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        ) : (
          <div className={`flex h-14 w-14 items-center justify-center rounded-full ${type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            <Icon className="h-7 w-7" />
          </div>
        )}
        <h1 className="mt-5 font-display text-2xl font-semibold">{title}</h1>
        {state === 'working' && (
          <p className="mt-2 text-sm text-muted-foreground">We validate the transaction server-side before marking anything as paid.</p>
        )}
        {state === 'done' && type === 'success' && (
          <p className="mt-2 text-sm text-muted-foreground">
            {formatCurrency(payment?.amount)} for request {payment?.requestNumber} was confirmed by the gateway. Your operator can now complete recycling processing.
          </p>
        )}
        {state === 'done' && type !== 'success' && (
          <p className="mt-2 text-sm text-muted-foreground">
            {reason || (type === 'cancelled' ? 'You cancelled the payment session.' : 'The gateway could not process this attempt.')} You can retry from your payments page.
          </p>
        )}
        {state === 'error' && <p className="mt-2 text-sm text-destructive">{message}</p>}
        {tranId && <p className="mt-4 rounded-lg bg-muted/50 px-3 py-1.5 font-mono text-xs text-muted-foreground">{tranId}</p>}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {state === 'error' && <Button onClick={() => void process()}>Try verification again</Button>}
          <Button asChild variant={state === 'error' ? 'outline' : 'default'}>
            <Link href="/dashboard/payments"><ArrowLeft className="h-4 w-4" /> Go to payments</Link>
          </Button>
          <Button asChild variant="outline"><Link href="/dashboard/requests">View requests</Link></Button>
        </div>
      </CardContent>
    </Card>
  );
}
