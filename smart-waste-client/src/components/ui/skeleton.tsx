import { cn } from '@/lib/utils';

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-xl bg-muted motion-reduce:animate-none',
        'bg-gradient-to-r from-emerald-500/[0.04] via-emerald-500/[0.12] to-emerald-500/[0.04]',
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };