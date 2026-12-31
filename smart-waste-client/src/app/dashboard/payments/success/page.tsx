import { Suspense } from 'react';
import { PaymentResult } from '@/components/dashboard/payment-result';
import { PageLoading } from '@/components/shared/states';

export const metadata = { title: 'Payment Verified' };

export default function PaymentSuccessPage() {
  return <Suspense fallback={<PageLoading label="Verifying payment…" />}><PaymentResult type="success" /></Suspense>;
}
