import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function StatsCard({
  label,
  value,
  hint,
  icon: Icon,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <Card className={cn('surface-card group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_42px_-30px_rgba(18,55,36,0.38)]', className)}>
      <CardContent className="relative flex items-start justify-between gap-3 p-5 sm:p-6">
        <span className="pointer-events-none absolute -right-5 -top-7 h-24 w-24 rounded-full bg-forest-50/70 transition-transform duration-300 group-hover:scale-110" />
        <div className="min-w-0">
          <p className="relative text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
          <p className="relative mt-3 text-[1.65rem] font-semibold leading-none tracking-tight text-forest-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        {Icon && (
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-forest-100 bg-forest-50 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
