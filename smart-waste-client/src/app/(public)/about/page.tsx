import type { Metadata } from 'next';
import Link from 'next/link';
import { Leaf, Recycle, ShieldCheck, Users, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FadeIn } from '@/components/shared/fade-in';
import { formatWeight } from '@/lib/format';
import { serverApiFetch } from '@/lib/server-api';
import type { PublicImpact } from '@/lib/types';

export const metadata: Metadata = { title: 'About Us' };
export const dynamic = 'force-dynamic';

const VALUES = [
  { icon: ShieldCheck, title: 'Measured transparency', text: 'Every collection is weighed per category and priced from rates saved at request time.' },
  { icon: Recycle, title: 'Responsible recovery', text: 'Recyclable and non-recyclable fractions are recorded separately so material outcomes are real.' },
  { icon: Users, title: 'Accountable teamwork', text: 'Customers, admins and operators each have clearly scoped permissions and responsibilities.' },
  { icon: Leaf, title: 'Practical sustainability', text: 'We make the convenient choice the responsible one for households and small businesses.' },
];

export default async function AboutPage() {
  const impact = await serverApiFetch<PublicImpact>('/public/impact').catch(() => ({
    completedPickups: 0, collectedKg: 0, recycledKg: 0, activeCategories: 0, activeAreas: 0,
  }));

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-forest-100 bg-[#f2f5ec] py-16 md:py-24">
        <div className="container grid items-center gap-12 lg:grid-cols-2">
          <FadeIn>
            <p className="eyebrow">About us</p>
            <h1 className="mt-3 max-w-2xl font-display text-[2.7rem] font-semibold leading-[1.05] text-forest-900 md:text-[3.6rem]">
              Making responsible waste collection simple and verifiable
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground">
              VerdantWaste connects households and businesses with trained collection operators through a clear,
              trackable workflow. We believe recycling works best when pricing is honest, weighing is accurate and
              every handoff is recorded.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild><Link href="/services">Explore services <ArrowRight className="h-4 w-4" /></Link></Button>
              <Button asChild variant="outline"><Link href="/register">Join as a customer</Link></Button>
            </div>
          </FadeIn>
          <FadeIn delay={0.1}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/about-illustration.svg" alt="Circular recycling workflow" className="w-full rounded-[1.75rem] border border-white bg-[#eaf2e9] shadow-[0_30px_70px_-48px_rgba(20,65,41,0.42)] ring-1 ring-forest-900/5" />
          </FadeIn>
        </div>
      </section>

      <section className="section-shell">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Our mission</p>
          <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">Keep materials in use, out of landfills</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Recycling only works when collected material is sorted, weighed and accounted for. Our platform gives
            customers visibility into each step and gives operators the tools to record real outcomes.
          </p>
        </FadeIn>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => {
            const Icon = v.icon;
            return (
              <FadeIn key={v.title} delay={i * 0.05}>
                <Card className="h-full surface-card">
                  <CardContent className="p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-primary"><Icon className="h-5 w-5" /></span>
                    <h3 className="mt-4 font-semibold">{v.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.text}</p>
                  </CardContent>
                </Card>
              </FadeIn>
            );
          })}
        </div>
      </section>

      <section className="border-y bg-white py-16">
        <div className="container">
          <p className="eyebrow text-center">Live platform record</p>
          <div className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-4 md:grid-cols-3">
            {[
              { label: 'Completed pickups', value: impact.completedPickups.toLocaleString() },
              { label: 'Total collected', value: formatWeight(impact.collectedKg) },
              { label: 'Material recycled', value: formatWeight(impact.recycledKg) },
            ].map((s) => (
              <Card key={s.label} className="surface-card text-center">
                <CardContent className="p-6">
                  <p className="font-display text-2xl font-semibold text-forest-900">{s.value}</p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">Figures reflect actual completed records in our system.</p>
        </div>
      </section>
    </>
  );
}
