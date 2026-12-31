import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { getServerUser } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  if (!user) redirect('/login?redirect=/admin/dashboard');
  if (user.role !== 'admin') redirect('/access-denied');
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
