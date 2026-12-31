import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { getServerUser } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function OperatorDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  if (!user) redirect('/login?redirect=/operator/dashboard');
  if (user.role !== 'operator') redirect('/access-denied');
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
