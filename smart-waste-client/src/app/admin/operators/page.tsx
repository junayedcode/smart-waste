import { PageHeader } from '@/components/shared/page-header';
import { OperatorManager } from '@/components/dashboard/admin/operator-manager';

export const metadata = { title: 'Operators' };

export default function AdminOperatorsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Operators"
        description="Provision operator accounts and monitor their active workload. Roles are assigned server-side only."
      />
      <OperatorManager />
    </div>
  );
}
