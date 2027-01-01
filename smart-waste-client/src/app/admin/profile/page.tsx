import { PageHeader } from '@/components/shared/page-header';
import { ProfileForm } from '@/components/dashboard/profile-form';
import { redirect } from 'next/navigation';
import { getServerUser } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function AdminProfilePage() {
  const user = await getServerUser();
  if (!user || user.role !== 'admin') redirect('/login');
  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Admin account" title="Profile" description="Manage your account details." />
      <ProfileForm user={user} />
    </div>
  );
}
