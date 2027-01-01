import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Brand } from '@/components/layout/brand';

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-7 overflow-hidden bg-[#f2f5ec] px-6 py-16 text-center">
      <div className="pointer-events-none absolute -right-24 -top-36 h-96 w-96 rounded-full border border-forest-200/60" />
      <div className="relative z-10"><Brand /></div>
      <div className="relative z-10 max-w-2xl space-y-3 rounded-[1.75rem] border border-white bg-white/90 px-7 py-10 shadow-[0_32px_80px_-55px_rgba(20,65,41,0.42)] sm:px-12 sm:py-14">
        <p className="eyebrow">404 · Page not found</p>
        <h1 className="font-display text-4xl font-semibold text-forest-900 md:text-5xl">This path leads nowhere</h1>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
          The page you are looking for may have moved or no longer exists. Let’s get you back on track.
        </p>
      </div>
      <div className="relative z-10 flex flex-wrap justify-center gap-3">
        <Button asChild><Link href="/">Back to home</Link></Button>
        <Button asChild variant="outline"><Link href="/waste-categories">Explore categories</Link></Button>
      </div>
    </div>
  );
}
