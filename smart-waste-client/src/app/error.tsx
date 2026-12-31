'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Brand } from '@/components/layout/brand';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-7 overflow-hidden bg-[#f2f5ec] px-6 py-16 text-center">
      <div className="relative z-10"><Brand /></div>
      <div className="relative z-10 max-w-2xl space-y-3 rounded-[1.75rem] border border-white bg-white/90 px-7 py-10 shadow-[0_32px_80px_-55px_rgba(20,65,41,0.42)] sm:px-12 sm:py-14">
        <p className="eyebrow">500 · Something went wrong</p>
        <h1 className="font-display text-4xl font-semibold text-foreground">We hit a snag</h1>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
          An unexpected error occurred while rendering this page. You can retry or return home.
        </p>
      </div>
      <div className="relative z-10 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button asChild variant="outline"><Link href="/">Back to home</Link></Button>
      </div>
    </div>
  );
}
