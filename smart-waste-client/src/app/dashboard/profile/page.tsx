import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { ProfileForm } from '@/components/dashboard/profile-form';
import { getServerUser } from '@/lib/server-api';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My Profile' };

export default async function ProfilePage() {
  const user = await getServerUser();
  if (!user) redirect('/login');
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="My profile" description="Keep your contact details up to date for pickup coordination." />
      <ProfileForm user={user} />
    </div>
  );
}
