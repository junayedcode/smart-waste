import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrency } from '@/lib/format';
import type { Category } from '@/lib/types';

export function CategoryCard({ category }: { category: Category }) {
  return (
    <Card className="group surface-card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-forest-200 hover:shadow-[0_22px_45px_-30px_rgba(18,55,36,0.38)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#eaf0e5]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={category.image}
          alt={category.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />
        <span className="absolute right-3 top-3 rounded-full border border-white/70 bg-white/95 px-3.5 py-1.5 text-xs font-bold text-forest-900 shadow-md shadow-forest-900/10 backdrop-blur">
          {formatCurrency(category.pricePerKg)} / kg
        </span>
      </div>
      <CardContent className="p-5 sm:p-6">
        <h3 className="text-lg font-semibold tracking-tight text-forest-900">{category.name}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{category.description}</p>
        {category.acceptedItems?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {category.acceptedItems.slice(0, 3).map((item) => (
              <span key={item} className="rounded-full border border-border/70 bg-muted/35 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                {item}
              </span>
            ))}
          </div>
        )}
        <Link
          href="/dashboard/request-pickup"
          className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          Schedule pickup <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardContent>
    </Card>
  );
}
