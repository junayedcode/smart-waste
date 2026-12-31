import { Suspense } from 'react';
import { PaymentResult } from '@/components/dashboard/payment-result';
import { PageLoading } from '@/components/shared/states';

export const metadata = { title: 'Payment Cancelled' };

export default function PaymentCancelledPage() {
  return <Suspense fallback={<PageLoading label="Recording cancellation…" />}><PaymentResult type="cancelled" /></Suspense>;
}
