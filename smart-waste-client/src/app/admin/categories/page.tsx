import { PageHeader } from '@/components/shared/page-header';
import { CategoryManager } from '@/components/dashboard/admin/category-manager';

export const metadata = { title: 'Waste Categories' };

export default function AdminCategoriesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin console"
        title="Waste categories"
        description="Manage material streams, per-kilogram pricing, accepted items and availability."
      />
      <CategoryManager />
    </div>
  );
}
