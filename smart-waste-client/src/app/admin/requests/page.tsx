import { PageHeader } from '@/components/shared/page-header';
import { RequestsTable } from '@/components/dashboard/requests-table';

export const metadata = { title: 'All Requests' };

export default function AdminRequestsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="All pickup requests"
        description="Approve and assign new requests, reassign before collection, or cancel when necessary."
      />
      <RequestsTable role="admin" showCustomer showOperator />
    </div>
  );
}
