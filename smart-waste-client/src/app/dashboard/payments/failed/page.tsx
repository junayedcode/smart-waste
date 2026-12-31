import { Suspense } from 'react';
import { PaymentResult } from '@/components/dashboard/payment-result';
import { PageLoading } from '@/components/shared/states';

export const metadata = { title: 'Payment Failed' };

export default function PaymentFailedPage() {
  return <Suspense fallback={<PageLoading label="Recording payment result…" />}><PaymentResult type="failed" /></Suspense>;
}
