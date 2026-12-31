import { PageHeader } from '@/components/shared/page-header';
import { PickupRequestForm } from './_components/pickup-request-form';
import { serverApiFetch } from '@/lib/server-api';
import type { Category, ServiceArea } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function RequestPickupPage() {
  const [categories, areas] = await Promise.all([
    serverApiFetch<Category[]>('/public/categories', { limit: 100 }).catch(() => [] as Category[]),
    serverApiFetch<ServiceArea[]>('/public/areas', { limit: 100 }).catch(() => [] as ServiceArea[]),
  ]);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="New pickup"
        title="Request a waste pickup"
        description="Build your pickup in three steps. Only active categories and service areas are available."
      />
      <PickupRequestForm categories={categories} areas={areas} />
    </div>
  );
}
