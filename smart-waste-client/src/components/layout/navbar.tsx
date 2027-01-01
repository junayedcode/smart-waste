'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, LayoutDashboard, User, LogOut, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { authClient, useSession } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Brand } from './brand';
import type { Role, User as AppUser } from '@/lib/types';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/services', label: 'Services' },
  { href: '/waste-categories', label: 'Waste Categories' },
];

function homeForRole(role: Role) {
  return role === 'admin' ? '/admin/dashboard' : role === 'operator' ? '/operator/dashboard' : '/dashboard';
}

export function Navbar({ initialUser }: { initialUser: AppUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const user = (session?.user as AppUser | undefined) ?? initialUser;
  const role = user?.role;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await authClient.signOut();
      toast.success('Signed out successfully');
      router.push('/');
      router.refresh();
    } catch {
      toast.error('Could not sign out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border/65 bg-white/90 shadow-[0_5px_24px_-22px_rgba(20,50,30,0.45)] backdrop-blur-xl">
      <div className="container flex h-[76px] items-center justify-between gap-4">
        <Brand />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'rounded-xl px-3.5 py-2.5 text-[0.82rem] font-semibold transition-colors',
                pathname === link.href ? 'bg-forest-50 text-forest-900' : 'text-foreground/65 hover:bg-forest-50/60 hover:text-forest-900'
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user && role ? (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href={homeForRole(role)}><LayoutDashboard className="h-4 w-4" /> Dashboard</Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-forest-100 text-xs font-semibold text-forest-800">
                      {(user.name || 'U').slice(0, 1).toUpperCase()}
                    </span>
                    <span className="max-w-[110px] truncate">{user.name}</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={role === 'customer' ? '/dashboard/profile' : role === 'admin' ? '/admin/profile' : '/operator/profile'}>
                      <User className="h-4 w-4" /> Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={homeForRole(role)}><LayoutDashboard className="h-4 w-4" /> Dashboard</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => void handleLogout()} disabled={loggingOut} className="text-destructive">
                    <LogOut className="h-4 w-4" /> {loggingOut ? 'Signing out…' : 'Log out'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link href="/login">Log in</Link></Button>
              <Button asChild size="sm"><Link href="/register">Get started</Link></Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-xl border border-border/70 bg-white p-2.5 text-foreground shadow-sm lg:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border/70 bg-white px-5 py-4 shadow-lg lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn('rounded-lg px-3 py-2.5 text-sm font-medium', pathname === link.href ? 'bg-forest-50 text-primary' : 'hover:bg-forest-50/60')}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t pt-4">
            {user && role ? (
              <>
                <Button asChild size="sm"><Link href={homeForRole(role)} onClick={() => setMobileOpen(false)}>Dashboard</Link></Button>
                <Button asChild variant="outline" size="sm"><Link href={role === 'customer' ? '/dashboard/profile' : role === 'admin' ? '/admin/profile' : '/operator/profile'} onClick={() => setMobileOpen(false)}>Profile</Link></Button>
                <Button variant="ghost" size="sm" onClick={() => void handleLogout()} disabled={loggingOut} className="text-destructive">
                  <LogOut className="h-4 w-4" /> Log out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="outline" size="sm"><Link href="/login" onClick={() => setMobileOpen(false)}>Log in</Link></Button>
                <Button asChild size="sm"><Link href="/register" onClick={() => setMobileOpen(false)}>Register</Link></Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
