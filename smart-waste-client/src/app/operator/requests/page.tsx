import { PageHeader } from '@/components/shared/page-header';
import { RequestsTable } from '@/components/dashboard/requests-table';

export const metadata = { title: 'Assigned Requests' };

export default function OperatorRequestsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operator portal"
        title="Assigned requests"
        description="Follow the workflow from approved to completed. Every action is recorded in the request timeline."
      />
      <RequestsTable role="operator" />
    </div>
  );
}
