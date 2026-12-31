import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { RequestsTable } from '@/components/dashboard/requests-table';
import { Button } from '@/components/ui/button';

export const metadata = { title: 'My Requests' };

export default function CustomerRequestsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer dashboard"
        title="My pickup requests"
        description="Search, filter and follow every step of your collection and recycling history."
        action={<Button asChild><Link href="/dashboard/request-pickup"><PlusCircle className="h-4 w-4" /> New request</Link></Button>}
      />
      <RequestsTable role="customer" />
    </div>
  );
}
