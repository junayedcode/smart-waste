import { PageHeader } from '@/components/shared/page-header';
import { AreaManager } from '@/components/dashboard/admin/area-manager';

export const metadata = { title: 'Service Areas' };

export default function AdminAreasPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Service areas"
        description="Define the active neighborhoods and cities where pickup collections are offered."
      />
      <AreaManager />
    </div>
  );
}
