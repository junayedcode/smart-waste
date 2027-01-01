'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Clock,
  PlusCircle,
  CreditCard,
  User,
  Recycle,
  FolderKanban,
  Users,
  MapPin,
  Tags,
  LogOut,
  Menu,
  ChevronDown,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import type { Role, User as AppUser } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Brand } from './brand';
import { NotificationBell } from './notification-bell';

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

const NAV: Record<Role, NavItem[]> = {
  customer: [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/request-pickup', label: 'Request Pickup', icon: PlusCircle },
    { href: '/dashboard/requests', label: 'My Requests', icon: Clock },
    { href: '/dashboard/payments', label: 'Payments', icon: CreditCard },
    { href: '/dashboard/profile', label: 'Profile', icon: User },
  ],
  operator: [
    { href: '/operator/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/operator/requests', label: 'Assigned Requests', icon: FolderKanban },
    { href: '/operator/recycling', label: 'Recycling Log', icon: Recycle },
    { href: '/operator/profile', label: 'Profile', icon: User },
  ],
  admin: [
    { href: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/admin/requests', label: 'All Requests', icon: FolderKanban },
    { href: '/admin/categories', label: 'Waste Categories', icon: Tags },
    { href: '/admin/operators', label: 'Operators', icon: Users },
    { href: '/admin/areas', label: 'Service Areas', icon: MapPin },
    { href: '/admin/recycling-centers', label: 'Recycling Centers', icon: Recycle },
    { href: '/admin/profile', label: 'Profile', icon: User },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  customer: 'Customer Portal',
  operator: 'Operator Portal',
  admin: 'Admin Console',
};

function SidebarNav({ items, pathname, onNavigate }: { items: NavItem[]; pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Dashboard navigation">
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.href === pathname || (item.href !== '/dashboard' && item.href !== '/operator/dashboard' && item.href !== '/admin/dashboard' && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200',
              active ? 'bg-forest-900 text-white shadow-md shadow-forest-900/10' : 'text-muted-foreground hover:bg-white hover:text-forest-900'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({ user, children }: { user: AppUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const items = NAV[user.role];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await authClient.signOut();
      toast.success('Signed out');
      router.push('/login');
      router.refresh();
    } catch {
      toast.error('Sign out failed');
    } finally {
      setLoggingOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-[76px] items-center border-b border-border/60 px-6">
        <Brand />
      </div>
      <div className="px-5 pt-6">
        <p className="rounded-xl border border-forest-100 bg-white px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-forest-700">
          {ROLE_LABEL[user.role]}
        </p>
      </div>
      <div className="flex-1 py-5">
        <SidebarNav items={items} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
      </div>
      <div className="border-t border-border/60 p-4">
        <Link href="/" className="flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-white hover:text-forest-900">
          <ExternalLink className="h-3.5 w-3.5" /> View public website
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f5f7f2]">
      <aside className="hidden w-[276px] shrink-0 border-r border-border/70 bg-[#f7f8f4] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetHeader className="sr-only"><SheetTitle>Navigation</SheetTitle></SheetHeader>
          {sidebarContent}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between gap-3 border-b border-border/60 bg-white/90 px-4 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
            <span className="text-sm font-semibold text-foreground">{ROLE_LABEL[user.role]}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <NotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-forest-100 text-xs font-semibold text-forest-800">
                    {(user.name || 'U').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[120px] truncate sm:inline">{user.name}</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  <p className="font-medium">{user.name}</p>
                  <p className="text-xs font-normal capitalize text-muted-foreground">{user.role} · {user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link href={user.role === 'customer' ? '/dashboard/profile' : user.role === 'admin' ? '/admin/profile' : '/operator/profile'}><User className="h-4 w-4" /> My profile</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/"><ExternalLink className="h-4 w-4" /> Public website</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void handleLogout()} disabled={loggingOut} className="text-destructive">
                  <LogOut className="h-4 w-4" /> {loggingOut ? 'Signing out…' : 'Log out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1480px] flex-1 p-4 sm:p-6 lg:p-9">{children}</main>
      </div>
    </div>
  );
}
