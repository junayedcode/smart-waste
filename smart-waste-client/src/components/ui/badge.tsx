import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[0.7rem] font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary bg-gradient-to-b from-white/15 to-transparent text-primary-foreground shadow-[0_6px_14px_-8px_rgba(18,55,36,0.6)]',
        secondary: 'border-border/60 bg-secondary text-secondary-foreground',
        destructive: 'border-transparent bg-destructive bg-gradient-to-b from-white/15 to-transparent text-destructive-foreground shadow-[0_6px_14px_-8px_rgba(127,29,29,0.6)]',
        outline: 'border-emerald-600/30 bg-emerald-500/[0.06] text-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };