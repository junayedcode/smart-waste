import { AIAssistant } from '@/components/shared/ai-assistant';
import type { User } from '@/lib/types';
import { Footer } from './footer';
import { Navbar } from './navbar';

export function PublicShell({ children, user }: { children: React.ReactNode; user: User | null }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar initialUser={user} />
      <main className="flex-1">{children}</main>
      <Footer />
      <AIAssistant />
    </div>
  );
}
