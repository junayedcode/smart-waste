import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Brand } from '@/components/layout/brand';

export default function UnauthorizedPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-7 overflow-hidden bg-[#f2f5ec] px-6 py-16 text-center">
      <Brand />
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-forest-100 bg-white text-primary shadow-sm">
        <LockKeyhole className="h-7 w-7" />
      </div>
      <div className="max-w-xl space-y-3 rounded-[1.75rem] border border-white bg-white/90 px-7 py-10 shadow-[0_32px_80px_-55px_rgba(20,65,41,0.42)] sm:px-12 sm:py-14">
        <p className="eyebrow">401 · Authentication required</p>
        <h1 className="font-display text-3xl font-semibold">Please sign in to continue</h1>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
          This area is reserved for signed-in customers, operators and administrators.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild><Link href="/login">Log in</Link></Button>
        <Button asChild variant="outline"><Link href="/">Back to home</Link></Button>
      </div>
    </div>
  );
}
