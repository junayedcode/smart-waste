import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PaymentStatusBadge } from '@/components/shared/status-badge';
import { PaymentRetryButton } from '@/components/dashboard/payment-detail-actions';
import { apiFetch, ApiClientError } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { getServerCookieHeader } from '@/lib/server-api';
import type { Payment } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookie = await getServerCookieHeader();
  let payment: Payment;
  try {
    payment = await apiFetch<Payment>(`/payments/${id}`, { cookie });
  } catch (err) {
    if (err instanceof ApiClientError && (err.status === 404 || err.status === 403)) notFound();
    throw err;
  }

  const canRetry = payment.status === 'FAILED' || payment.status === 'UNPAID';

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Button asChild variant="ghost" size="sm"><Link href="/dashboard/payments"><ArrowLeft className="h-4 w-4" /> Back to payments</Link></Button>
      <Card className="surface-card">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Payment details</CardTitle>
            <p className="mt-1 font-mono text-xs text-muted-foreground">{payment.transactionId}</p>
          </div>
          <PaymentStatusBadge status={payment.status} />
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['Request', <Link key="req" href={`/dashboard/requests/${payment.requestId}`} className="font-semibold text-primary hover:underline">{payment.requestNumber}</Link>],
              ['Amount', <span key="amt" className="font-semibold">{formatCurrency(payment.amount)} {payment.currency}</span>],
              ['Gateway', payment.gateway],
              ['Attempt', `#${payment.attemptNumber}`],
              ['Created', formatDate(payment.createdAt, true)],
              ['Paid at', payment.paidAt ? formatDate(payment.paidAt, true) : '—'],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
                <p className="mt-1">{value}</p>
              </div>
            ))}
          </div>
          {payment.failureReason && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-destructive">
              <p className="font-semibold text-xs uppercase">Failure reason</p>
              <p className="mt-1">{payment.failureReason}</p>
            </div>
          )}
          {canRetry && <PaymentRetryButton payment={payment} onDone={() => undefined} />}
        </CardContent>
      </Card>
    </div>
  );
}
