import Link from 'next/link';
import {
  ArrowRight,
  Scale,
  ShieldCheck,
  Recycle,
  Truck,
  Sparkles,
  CheckCircle2,
  MapPin,
  Clock,
  BadgeCheck,
  Leaf,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CategoryCard } from '@/components/public/category-card';
import { FadeIn } from '@/components/shared/fade-in';
import { formatCurrency, formatWeight } from '@/lib/format';
import { serverApiFetch } from '@/lib/server-api';
import type { Category, PublicImpact, ServiceArea } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function loadHomeData() {
  const [categories, areas, impact] = await Promise.all([
    serverApiFetch<Category[]>('/public/categories', { limit: 50 }).catch(() => [] as Category[]),
    serverApiFetch<ServiceArea[]>('/public/areas', { limit: 50 }).catch(() => [] as ServiceArea[]),
    serverApiFetch<PublicImpact>('/public/impact').catch(() => ({
      completedPickups: 0, collectedKg: 0, recycledKg: 0, activeCategories: 0, activeAreas: 0,
    })),
  ]);
  return { categories, areas, impact };
}

const WHY = [
  { icon: Scale, title: 'Weighed on site, paid fairly', text: 'Final fees are calculated by the backend using the exact category price saved when you requested the pickup.' },
  { icon: ShieldCheck, title: 'Verified payments only', text: 'SSLCommerz confirms every transaction server-side before a request is marked paid. No guesswork, no double charges.' },
  { icon: Truck, title: 'Scheduled & assigned operators', text: 'Every approved pickup is assigned to an active operator who confirms your collection window.' },
  { icon: Recycle, title: 'Accounted-for recycling', text: 'Operators record recyclable and non-recyclable weights that must match the total collected weight.' },
];

const STEPS = [
  { title: 'Submit a pickup request', text: 'Select active waste categories, estimated weights, your area and preferred time slot.' },
  { title: 'Admin approval', text: 'An admin reviews and assigns an active operator—or explains a rejection with a reason.' },
  { title: 'Confirm schedule', text: 'Your operator confirms the pickup date and time before arriving.' },
  { title: 'Collection & weighing', text: 'Actual weights per category are recorded with proof, and the final fee is calculated.' },
  { title: 'Pay securely', text: 'Complete the verified SSLCommerz payment when your request is ready.' },
  { title: 'Recycling completed', text: 'Recyclable and residual weights are logged and processing is closed out.' },
];

const TIPS = [
  'Rinse plastic bottles and flatten cardboard before setting them out—clean material is easier to recycle.',
  'Keep glass separate from paper and plastics to avoid contamination during sorting.',
  'Remove food residue from metal cans and avoid mixing wet organic waste with dry recyclables.',
  'Reuse cardboard boxes and containers first; recycle only what has reached the end of its useful life.',
];

export default async function HomePage() {
  const { categories, areas, impact } = await loadHomeData();
  const featured = categories.slice(0, 6);

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-forest-100 bg-[#f2f5ec]">
        <div className="pointer-events-none absolute -right-36 -top-52 h-[34rem] w-[34rem] rounded-full border border-forest-200/40" />
        <div className="pointer-events-none absolute -right-8 -top-28 h-[23rem] w-[23rem] rounded-full border border-forest-200/35" />
        <div className="container relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:py-24 xl:py-28">
          <div className="lg:col-span-6">
            <Badge variant="outline" className="mb-6 border-forest-200/80 bg-white/80 px-3.5 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.11em] text-forest-800 shadow-sm shadow-forest-900/5">
              <Leaf className="mr-1.5 h-3.5 w-3.5" /> Smarter collection, cleaner neighbourhoods
            </Badge>
            <h1 className="max-w-[44rem] font-display text-[2.65rem] font-semibold leading-[1.04] text-forest-900 sm:text-5xl lg:text-[3.7rem] xl:text-[4.15rem]">
              Waste collection that <span className="text-primary">accounts for every kilogram.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[0.98rem] leading-7 text-muted-foreground">
              Schedule a doorstep pickup for your recyclables, see transparent per-kg pricing before you book,
              and follow your request from collection through verified payment and responsible processing.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Button asChild size="lg">
                <Link href="/dashboard/request-pickup">Request a pickup <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/categories">Explore waste categories</Link>
              </Button>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-semibold text-foreground/65">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary" /> Transparent per-kg rates</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary" /> Verified gateway payments</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary" /> Tracked recycling weights</span>
            </div>
          </div>

          <FadeIn className="lg:col-span-6">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-illustration.svg"
                alt="Green recycling collection van with sorted bins"
                className="w-full rounded-[1.75rem] border border-white bg-[#eaf2e9] shadow-[0_34px_72px_-46px_rgba(20,65,41,0.42)] ring-1 ring-forest-900/5"
              />
              <Card className="absolute -bottom-5 left-4 hidden w-56 border-forest-100 shadow-md sm:block">
                <CardContent className="flex items-center gap-3 p-3.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-100 text-primary">
                    <Recycle className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Recycled so far</p>
                    <p className="text-lg font-semibold text-foreground">{formatWeight(impact.recycledKg)}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Live platform impact (real aggregates, never fabricated) */}
      <section className="border-b bg-white">
        <div className="container grid grid-cols-2 gap-6 py-9 md:grid-cols-4">
          {[
            { label: 'Completed pickups', value: impact.completedPickups.toLocaleString() },
            { label: 'Material recycled', value: formatWeight(impact.recycledKg) },
            { label: 'Active categories', value: String(impact.activeCategories) },
            { label: 'Service areas', value: String(impact.activeAreas) },
          ].map((stat) => (
            <div key={stat.label} className="text-center md:text-left">
              <p className="font-display text-2xl font-semibold text-forest-900 md:text-3xl">{stat.value}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Active categories */}
      <section className="section-shell">
        <FadeIn>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">What we collect</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-foreground md:text-4xl">Active waste categories</h2>
              <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
                Select any combination of materials for a single pickup. Prices are per kilogram and locked in when your request is created.
              </p>
            </div>
            <Button asChild variant="outline"><Link href="/categories">View all categories <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </FadeIn>

        {featured.length ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((category, i) => (
              <FadeIn key={category._id} delay={i * 0.05}>
                <CategoryCard category={category} />
              </FadeIn>
            ))}
          </div>
        ) : (
          <Card className="mt-10 surface-card p-10 text-center text-sm text-muted-foreground">
            No active waste categories are published yet. Please check back shortly.
          </Card>
        )}
      </section>

      {/* Why choose us */}
      <section className="border-y bg-forest-50/60 py-16 md:py-24">
        <div className="container">
          <FadeIn className="max-w-2xl">
            <p className="eyebrow">Why VerdantWaste</p>
            <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">Built on accountability, not promises</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              From the moment you book to the moment your materials are processed, every number has a record behind it.
            </p>
          </FadeIn>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map((item, i) => {
              const Icon = item.icon;
              return (
                <FadeIn key={item.title} delay={i * 0.06}>
                  <Card className="h-full surface-card">
                    <CardContent className="p-6">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-100 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-4 text-base font-semibold">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                    </CardContent>
                  </Card>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section-shell">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">Six clear steps from request to recycling</h2>
          <p className="mt-3 text-sm text-muted-foreground">Track every status change in your dashboard as your request moves through the workflow.</p>
        </FadeIn>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <FadeIn key={step.title} delay={i * 0.05}>
              <div className="flex h-full gap-4 rounded-xl border bg-card p-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* Recycling awareness */}
      <section className="border-y bg-white py-16 md:py-24">
        <div className="container grid items-center gap-10 lg:grid-cols-2">
          <FadeIn>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/awareness-illustration.svg" alt="Sorted household recycling bins" className="w-full rounded-3xl border bg-[#F1F5EE]" />
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="eyebrow">Recycling awareness</p>
            <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">Better sorting starts at home</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              A few simple habits keep recyclable streams clean and increase the share of material that can genuinely be recovered.
            </p>
            <ul className="mt-6 space-y-3">
              {TIPS.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5 text-sm text-foreground/90">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {tip}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild><Link href="/services">See our services <ArrowRight className="h-4 w-4" /></Link></Button>
              <Button asChild variant="outline"><Link href="/about">About our mission</Link></Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Additional section 1: Transparent pricing */}
      <section className="section-shell">
        <FadeIn className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Transparent pricing</p>
            <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">Saved rates, calculated by weight</h2>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
              Your estimate uses these live category rates. When your waste is collected, the final fee uses the same saved rate and the actual recorded weight.
            </p>
          </div>
        </FadeIn>
        <Card className="mt-8 surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold">Accepted examples</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Rate / kg</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c._id} className="border-b last:border-0">
                    <td className="px-5 py-3.5 font-medium">{c.name}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{c.acceptedItems?.join(', ') || 'See category details'}</td>
                    <td className="px-5 py-3.5 text-right font-semibold text-forest-800">{formatCurrency(c.pricePerKg)}</td>
                  </tr>
                ))}
                {categories.length === 0 && (
                  <tr><td colSpan={3} className="px-5 py-8 text-center text-muted-foreground">No active rates published yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* Additional section 2: Service areas + CTA */}
      <section className="border-t bg-forest-900 py-16 text-forest-100 md:py-20">
        <div className="container grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-forest-300">Coverage</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-white md:text-4xl">Active service areas</h2>
            <p className="mt-3 text-sm leading-relaxed text-forest-100/75">
              Pickups are available only in the active areas below. Choose your area when booking so your request is routed correctly.
            </p>
            <Button asChild size="lg" className="mt-7 bg-white text-forest-900 hover:bg-forest-50">
              <Link href={categories.length ? '/register' : '/categories'}>Create your account <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {areas.map((area) => (
              <div key={area._id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="flex items-center gap-2 font-semibold text-white"><MapPin className="h-4 w-4 text-forest-300" /> {area.name}</p>
                <p className="mt-1 text-xs text-forest-200/80">{area.city}</p>
                <p className="mt-2 text-xs leading-relaxed text-forest-100/65">{area.description}</p>
              </div>
            ))}
            {areas.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-forest-100/70 sm:col-span-2">
                Service areas are being configured. Check back soon.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Additional useful section: Quick answers */}
      <section className="section-shell">
        <div className="grid gap-8 lg:grid-cols-3">
          {[
            { icon: Clock, title: 'When can I cancel?', text: 'You can cancel your own request any time before collection starts—from Requested through Scheduled.' },
            { icon: BadgeCheck, title: 'How is my final fee set?', text: 'Only by the backend: actual collected weight per category multiplied by the price saved on your request.' },
            { icon: Sparkles, title: 'Not sure which category?', text: 'Open the Waste Assistant in the corner and describe your items for grounded guidance.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="surface-card">
                <CardContent className="p-6">
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-3 font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </>
  );
}
