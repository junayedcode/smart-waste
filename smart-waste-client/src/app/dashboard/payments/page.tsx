import { Suspense } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { PaymentsTable } from '@/components/dashboard/payments-table';
import { PageLoading } from '@/components/shared/states';

export const metadata = { title: 'Payments' };

export default function PaymentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer dashboard"
        title="Payments & invoices"
        description="Review payment attempts, verify receipts and settle await-payment invoices through SSLCommerz."
      />
      <Suspense fallback={<PageLoading label="Loading payments…" />}>
        <PaymentsTable />
      </Suspense>
    </div>
  );
}
