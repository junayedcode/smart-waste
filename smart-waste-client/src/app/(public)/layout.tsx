import { PublicShell } from '@/components/layout/public-shell';
import { getServerUser } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  return <PublicShell user={user}>{children}</PublicShell>;
}
