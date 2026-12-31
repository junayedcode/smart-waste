import { PageHeader } from '@/components/shared/page-header';
import { RequestsTable } from '@/components/dashboard/requests-table';

export const metadata = { title: 'Recycling Log' };

export default function OperatorRecyclingPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operator portal"
        title="Recycling log"
        description="Paid collections ready for recycling breakdown and completion. Change the status filter to review completed work."
      />
      <RequestsTable role="operator" defaultStatus="PAID" />
    </div>
  );
}
