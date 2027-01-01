import Link from 'next/link';
import { ArrowRight, CheckCircle2, ClipboardList, Recycle, Scale } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatsCard } from '@/components/shared/stats-card';
import { RequestStatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/states';
import { CategoryDistributionChart, MonthlyRequestsChart, StatusDistributionChart, WasteBreakdownChart } from '@/components/shared/charts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatDate, formatWeight } from '@/lib/format';
import { serverApiFetch } from '@/lib/server-api';
import type { OperatorStats } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function OperatorDashboardPage() {
  const stats = await serverApiFetch<OperatorStats>('/stats').catch(() => null);
  const actionable = (stats?.counts.approved ?? 0) + (stats?.counts.scheduled ?? 0) + (stats?.counts.collected ?? 0) + (stats?.counts.paid ?? 0);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Operator portal"
        title="Your field operations"
        description="Confirm schedules, weigh collections, request payment and log recycling outcomes."
        action={<Button asChild><Link href="/operator/requests"><ClipboardList className="h-4 w-4" /> Assigned requests</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatsCard label="Assigned requests" value={stats?.counts.total ?? 0} hint={`${actionable} need action`} icon={ClipboardList} />
        <StatsCard label="New (approved)" value={stats?.counts.approved ?? 0} hint="Need scheduling" icon={ClipboardList} />
        <StatsCard label="Scheduled" value={stats?.counts.scheduled ?? 0} hint="Confirmed pickups" icon={ClipboardList} />
        <StatsCard label="Collected" value={stats?.counts.collected ?? 0} hint="Awaiting payment request/processing" icon={Scale} />
        <StatsCard label="Completed" value={stats?.counts.completed ?? 0} hint="Fully recycled" icon={CheckCircle2} />
        <StatsCard label="Collected (kg)" value={formatWeight(stats?.collectedKg ?? 0)} hint={`${formatWeight(stats?.recyclableKg ?? 0)} recyclable`} icon={Recycle} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8"><MonthlyRequestsChart data={stats?.monthlySeries ?? []} title="Monthly assignments & collected weight" showWeight /></div>
        <div className="lg:col-span-4"><StatusDistributionChart data={stats?.statusDistribution ?? []} /></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <CategoryDistributionChart data={stats?.categoryDistribution ?? []} />
        <WasteBreakdownChart recyclableKg={stats?.recyclableKg ?? 0} nonRecyclableKg={stats?.nonRecyclableKg ?? 0} />
      </div>

      <Card className="surface-card">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div><CardTitle className="text-base">Recent assignments</CardTitle><CardDescription>Requests assigned to you</CardDescription></div>
          <Button asChild variant="outline" size="sm"><Link href="/operator/requests">View all <ArrowRight className="h-4 w-4" /></Link></Button>
        </CardHeader>
        <CardContent>
          {stats?.recentRequests?.length ? (
            <div className="divide-y">
              {stats.recentRequests.map((r) => (
                <Link key={r._id} href={`/operator/requests/${r._id}`} className="flex flex-col gap-2 py-3.5 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">{r.requestNumber} <span className="ml-2 font-normal text-muted-foreground">{r.customerName}</span></p>
                    <p className="text-xs text-muted-foreground">{r.items.map((i) => i.categoryName).join(', ')} · {formatDate(r.preferredDate)}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold">{formatCurrency(r.finalFee ?? r.estimatedFee)}</span>
                    <RequestStatusBadge status={r.status} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No assignments yet" description="Admin-assigned requests will show up here." />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
