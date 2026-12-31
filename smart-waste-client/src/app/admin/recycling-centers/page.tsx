import { PageHeader } from '@/components/shared/page-header';
import { RecyclingCenterManager } from '@/components/dashboard/admin/recycling-center-manager';

export const metadata = { title: 'Recycling Centers' };

export default function AdminRecyclingCentersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Recycling centers"
        description="Manage the active centers operators can choose when recording recycling outcomes."
      />
      <RecyclingCenterManager />
    </div>
  );
}
