import Link from 'next/link';
import { Recycle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Brand({ href = '/', light = false, compact = false, className }: {
  href?: string;
  light?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn('inline-flex items-center gap-2.5', className)}>
      <span className={cn('flex h-10 w-10 items-center justify-center rounded-[0.9rem] shadow-sm', light ? 'bg-white/15 text-white' : 'bg-gradient-to-br from-forest-600 to-forest-900 text-primary-foreground')}>
        <Recycle className="h-5 w-5" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={cn('text-[1.02rem] font-bold tracking-[-0.04em]', light ? 'text-white' : 'text-foreground')}>
            Verdant<span className={light ? 'text-forest-200' : 'text-primary'}>Waste</span>
          </span>
          <span className={cn('mt-1 text-[10px] font-medium uppercase tracking-[0.14em]', light ? 'text-forest-100/75' : 'text-muted-foreground')}>
            Smart Collection & Recycling
          </span>
        </span>
      )}
    </Link>
  );
}
