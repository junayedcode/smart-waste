import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CategoryCard } from '@/components/public/category-card';
import { FadeIn } from '@/components/shared/fade-in';
import { formatCurrency } from '@/lib/format';
import { serverApiFetch } from '@/lib/server-api';
import type { Category, ServiceArea } from '@/lib/types';

export const metadata: Metadata = { title: 'Our Services' };
export const dynamic = 'force-dynamic';

interface ServicesData {
  categories: Category[];
  areas: ServiceArea[];
  steps: Array<{ title: string; description: string }>;
}

export default async function ServicesPage() {
  const data = await serverApiFetch<ServicesData>('/public/services').catch(() => ({
    categories: [], areas: [], steps: [],
  }));

  return (
    <>
      <section className="border-b border-forest-100 bg-[#f2f5ec] py-16 md:py-24">
        <div className="container max-w-3xl">
          <p className="eyebrow">Services</p>
          <h1 className="mt-3 font-display text-[2.7rem] font-semibold leading-[1.05] text-forest-900 md:text-[3.7rem]">
            Doorstep collection for every recyclable stream
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
            Combine active waste categories in a single pickup request. Your estimated fee updates as you choose
            materials and weights, and the final fee is calculated only after on-site weighing.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/dashboard/request-pickup">Book a pickup <ArrowRight className="h-4 w-4" /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link href="/categories">Category prices</Link></Button>
          </div>
        </div>
      </section>

      <section className="section-shell">
        <FadeIn>
          <p className="eyebrow">What we collect</p>
          <h2 className="mt-2 font-display text-3xl font-semibold">Live service catalogue</h2>
          <p className="mt-2 text-sm text-muted-foreground">Only active categories can be selected for new pickups.</p>
        </FadeIn>
        {data.categories.length ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.categories.map((category, i) => (
              <FadeIn key={category._id} delay={i * 0.04}>
                <CategoryCard category={category} />
              </FadeIn>
            ))}
          </div>
        ) : (
          <Card className="mt-8 surface-card p-10 text-center text-sm text-muted-foreground">No active services are configured yet.</Card>
        )}
      </section>

      <section className="border-y bg-forest-50/60 py-16">
        <div className="container grid gap-10 lg:grid-cols-2">
          <FadeIn>
            <p className="eyebrow">The process</p>
            <h2 className="mt-2 font-display text-3xl font-semibold">From request to completion</h2>
            <div className="mt-7 space-y-5">
              {(data.steps.length ? data.steps : []).map((step, i) => (
                <div key={step.title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{i + 1}</span>
                  <div>
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </FadeIn>

          <FadeIn delay={0.1}>
            <Card className="surface-card">
              <CardContent className="p-6">
                <h3 className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-primary" /> Where we operate</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">New pickup requests are limited to active service areas.</p>
                <div className="mt-5 space-y-3">
                  {data.areas.map((area) => (
                    <div key={area._id} className="rounded-lg border bg-muted/25 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">{area.name}</p>
                        <Badge variant="outline" className="border-forest-200 bg-forest-50 text-forest-800">{area.city}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{area.description}</p>
                      {area.postalCodes?.length > 0 && (
                        <p className="mt-2 text-[11px] text-muted-foreground">Postal codes: {area.postalCodes.join(', ')}</p>
                      )}
                    </div>
                  ))}
                  {data.areas.length === 0 && <p className="text-sm text-muted-foreground">No active service areas yet.</p>}
                </div>
              </CardContent>
            </Card>
          </FadeIn>
        </div>
      </section>

      <section className="section-shell">
        <FadeIn>
          <Card className="surface-card flex flex-col items-start justify-between gap-6 bg-forest-900 p-8 text-forest-100 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">Ready to schedule your first pickup?</h2>
              <p className="mt-2 text-sm text-forest-100/75">Create a free customer account and choose your materials in minutes.</p>
            </div>
            <Button asChild size="lg" className="bg-white text-forest-900 hover:bg-forest-50">
              <Link href="/register">Get started <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </Card>
        </FadeIn>
      </section>
    </>
  );
}
