import Link from 'next/link';
import { Leaf } from 'lucide-react';
import { Brand } from '@/components/layout/brand';

export function AuthShell({
  title,
  subtitle,
  children,
  switchHref,
  switchText,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  switchHref: string;
  switchText: string;
}) {
  return (
    <div className="grid min-h-[calc(100vh-4.75rem)] bg-[#f5f7f2] lg:grid-cols-[1fr_0.9fr]">
      <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16 xl:px-24">
        <div className="mx-auto w-full max-w-md">
          <Brand />
          <p className="eyebrow mt-10">Your circular service, made simple</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-forest-900 sm:text-4xl">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
          <div className="mt-7 rounded-2xl border border-border/70 bg-white p-5 shadow-[0_24px_60px_-42px_rgba(20,50,30,0.4)] sm:p-6">{children}</div>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {switchText}{' '}
            <Link href={switchHref} className="font-semibold text-primary hover:underline">
              {switchHref.includes('register') ? 'Create an account' : 'Log in'}
            </Link>
          </p>
        </div>
      </div>
      <div className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden bg-forest-900 p-12 text-forest-100 lg:flex xl:p-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero-illustration.svg" alt="Recycling collection illustration" className="absolute inset-0 h-full w-full scale-[1.12] object-cover opacity-30 mix-blend-screen" />
        <div className="absolute inset-0 bg-gradient-to-br from-forest-900/70 via-forest-900/50 to-forest-900/85" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[0.68rem] font-bold uppercase tracking-[0.16em]">
            <Leaf className="h-3.5 w-3.5" /> VerdantWaste
          </span>
          <h2 className="mt-10 max-w-lg font-display text-4xl font-semibold leading-[1.12] text-white xl:text-5xl">
            A clearer way to recycle, from your doorstep to the sorting line.
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-forest-100/80">
            Book verified pickups, follow every status update, pay only after actual weighing, and see how much material is recovered.
          </p>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-7 text-xs">
          <div><p className="font-semibold text-white">Weighed</p><p className="mt-1 text-forest-200/75">Per category on site</p></div>
          <div><p className="font-semibold text-white">Verified</p><p className="mt-1 text-forest-200/75">Server-side payments</p></div>
          <div><p className="font-semibold text-white">Tracked</p><p className="mt-1 text-forest-200/75">Recycling outcomes</p></div>
        </div>
      </div>
    </div>
  );
}
