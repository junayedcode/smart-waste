import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-12 w-full rounded-xl border border-input bg-background px-4 py-2 text-base sm:text-sm',
        'shadow-[0_1px_2px_rgba(18,55,36,0.05)] transition duration-200',
        'placeholder:text-muted-foreground/70 hover:border-emerald-600/40',
        'focus-visible:border-emerald-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/15',
        'aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/15',
        'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
        'file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-500/10 file:px-3 file:py-1 file:text-sm file:font-medium file:text-foreground',
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export { Input };