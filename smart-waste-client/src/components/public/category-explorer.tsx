'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CategoryCard } from './category-card';
import type { Category } from '@/lib/types';
import { EmptyState } from '@/components/shared/states';

export function CategoryExplorer({ initialCategories, initialSlug }: { initialCategories: Category[]; initialSlug?: string }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'name' | 'price-asc' | 'price-desc'>('name');
  const [activeSlug, setActiveSlug] = useState(initialSlug || '');

  const categories = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = initialCategories.filter((c) => {
      if (activeSlug && c.slug !== activeSlug) return false;
      return !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.acceptedItems?.some((item) => item.toLowerCase().includes(q));
    });
    return [...filtered].sort((a, b) => {
      if (sort === 'price-asc') return a.pricePerKg - b.pricePerKg;
      if (sort === 'price-desc') return b.pricePerKg - a.pricePerKg;
      return a.name.localeCompare(b.name);
    });
  }, [initialCategories, query, sort, activeSlug]);

  return (
    <>
      <section className="border-b border-forest-100 bg-[#f2f5ec] py-16 md:py-24">
        <div className="container max-w-3xl">
          <p className="eyebrow">Waste categories</p>
          <h1 className="mt-3 font-display text-[2.7rem] font-semibold leading-[1.05] text-forest-900 md:text-[3.7rem]">
            Know what we collect and what it costs
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
            Browse active material streams, accepted examples and current per-kilogram rates. Inactive categories are
            hidden from new requests while existing records keep their original saved prices.
          </p>
        </div>
      </section>

      <section className="section-shell">
        <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-5">
          <div className="flex flex-wrap gap-2 order-last w-full">
            <Button type="button" size="sm" variant={!activeSlug ? 'default' : 'outline'} onClick={() => setActiveSlug('')}>All</Button>
            {initialCategories.map((c) => (
              <Button key={c._id} type="button" size="sm" variant={activeSlug === c.slug ? 'default' : 'outline'} onClick={() => setActiveSlug(c.slug)}>{c.name}</Button>
            ))}
          </div>
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search categories or accepted items…"
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground">Sort by</span>
            {([
              ['name', 'Name'],
              ['price-asc', 'Price: low to high'],
              ['price-desc', 'Price: high to low'],
            ] as const).map(([value, label]) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={sort === value ? 'default' : 'outline'}
                onClick={() => setSort(value)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        {categories.length ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => <CategoryCard key={category._id} category={category} />)}
          </div>
        ) : (
          <EmptyState
            title="No matching categories"
            description={initialCategories.length ? 'Try a different search term.' : 'Active categories will appear here once configured.'}
            className="mt-8"
            action={query ? <Button variant="outline" onClick={() => setQuery('')}>Clear search</Button> : undefined}
          />
        )}

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-forest-100 bg-gradient-to-br from-forest-50 to-white p-7 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-display text-xl font-semibold">Ready to book a collection?</h2>
            <p className="mt-1 text-sm text-muted-foreground">Choose multiple categories and get an instant estimate.</p>
          </div>
          <Button asChild><Link href="/dashboard/request-pickup">Request pickup <ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
      </section>
    </>
  );
}
