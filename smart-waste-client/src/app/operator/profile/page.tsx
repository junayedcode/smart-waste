import { PageHeader } from '@/components/shared/page-header';
import { ProfileForm } from '@/components/dashboard/profile-form';
import { redirect } from 'next/navigation';
import { getServerUser } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function OperatorProfilePage() {
  const user = await getServerUser();
  if (!user || user.role !== 'operator') redirect('/login');
  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Operator account" title="Profile" description="Manage your account details." />
      <ProfileForm user={user} />
    </div>
  );
}
