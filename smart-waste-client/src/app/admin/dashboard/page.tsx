import Link from 'next/link';
import { ArrowRight, Boxes, CircleDollarSign, MapPin, Recycle, Users } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatsCard } from '@/components/shared/stats-card';
import { RequestStatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/states';
import {
  AreaCollectionChart,
  CategoryDistributionChart,
  MonthlyCollectionChart,
  MonthlyRequestsChart,
  RecyclingCenterPerformanceChart,
  StatusDistributionChart,
  WasteBreakdownChart,
} from '@/components/shared/charts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatDate, formatWeight } from '@/lib/format';
import { serverApiFetch } from '@/lib/server-api';
import type { AdminStats } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const stats = await serverApiFetch<AdminStats>('/stats/admin').catch(() => null);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Admin console"
        title="Platform overview"
        description="Live operational, financial and recycling metrics calculated from real records."
        action={<Button asChild><Link href="/admin/requests"><Boxes className="h-4 w-4" /> Review requests</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatsCard label="Customers" value={stats?.counts.customers ?? 0} hint="Registered customer accounts" icon={Users} />
        <StatsCard label="Operators" value={stats?.counts.operators ?? 0} hint="Field operators" icon={Users} />
        <StatsCard label="Total requests" value={stats?.counts.requests ?? 0} hint={`${stats?.counts.paidPayments ?? 0} paid payments`} icon={Boxes} />
        <StatsCard label="Pending" value={stats?.statusDistribution?.find((s) => s.status === 'REQUESTED')?.count ?? 0} hint="Awaiting admin review" icon={Boxes} />
        <StatsCard label="Scheduled" value={stats?.statusDistribution?.find((s) => s.status === 'SCHEDULED')?.count ?? 0} hint="Confirmed pickups" icon={MapPin} />
        <StatsCard label="Completed" value={stats?.statusDistribution?.find((s) => s.status === 'COMPLETED')?.count ?? 0} hint="Fully processed" icon={Recycle} />
        <StatsCard label="Collected (kg)" value={formatWeight(stats?.counts.totalWasteKg ?? 0)} hint="Actual collected weight" icon={Recycle} />
        <StatsCard label="Recycled (kg)" value={formatWeight(stats?.counts.recycledWasteKg ?? 0)} hint={`${formatWeight(stats?.counts.nonRecyclableKg ?? 0)} non-recyclable`} icon={Recycle} />
        <StatsCard label="Revenue" value={formatCurrency(stats?.counts.revenue ?? 0)} hint="Verified SSLCommerz payments" icon={CircleDollarSign} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <MonthlyRequestsChart data={stats?.monthlySeries ?? []} title="Requests & revenue" showRevenue />
        </div>
        <div className="lg:col-span-4">
          <StatusDistributionChart data={stats?.statusDistribution ?? []} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <MonthlyCollectionChart data={stats?.monthlySeries ?? []} />
        <AreaCollectionChart data={stats?.areaDistribution ?? []} />
        <RecyclingCenterPerformanceChart data={stats?.recyclingCenterPerformance ?? []} />
        <WasteBreakdownChart
          recyclableKg={stats?.counts.recycledWasteKg ?? 0}
          nonRecyclableKg={stats?.counts.nonRecyclableKg ?? 0}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <CategoryDistributionChart data={stats?.categoryDistribution ?? []} />
        </div>
        <Card className="surface-card lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Operational breakdown</CardTitle>
            <CardDescription>Key figures across all customers and operators</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {[
              ['Customers', stats?.counts.customers ?? 0],
              ['Operators', stats?.counts.operators ?? 0],
              ['Admins', stats?.counts.admins ?? 0],
              ['Paid payments', stats?.counts.paidPayments ?? 0],
              ['Total collected', formatWeight(stats?.counts.totalWasteKg ?? 0)],
              ['Recyclable', formatWeight(stats?.counts.recycledWasteKg ?? 0)],
              ['Non-recyclable', formatWeight(stats?.counts.nonRecyclableKg ?? 0)],
              ['Active categories', stats?.activeCategories ?? 0],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex items-center justify-between rounded-lg border bg-muted/20 px-3.5 py-3 text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold">{value}</span>
              </div>
            ))}
            <div className="flex items-center gap-2 rounded-lg bg-forest-50 px-3.5 py-3 text-xs text-forest-900 sm:col-span-2">
              <Users className="h-4 w-4 shrink-0" />
              Operators are created only by administrators and can be deactivated when no active requests remain assigned.
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="surface-card">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div><CardTitle className="text-base">Recent requests</CardTitle><CardDescription>Latest activity across the platform</CardDescription></div>
          <Button asChild variant="outline" size="sm"><Link href="/admin/requests">All requests <ArrowRight className="h-4 w-4" /></Link></Button>
        </CardHeader>
        <CardContent>
          {stats?.recentRequests?.length ? (
            <div className="divide-y">
              {stats.recentRequests.map((r) => (
                <Link key={r._id} href={`/admin/requests/${r._id}`} className="flex flex-col gap-2 py-3.5 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">{r.requestNumber} <span className="ml-2 font-normal text-muted-foreground">{r.customerName}</span></p>
                    <p className="text-xs text-muted-foreground">{r.areaSnapshot.name} · {formatDate(r.createdAt, true)} · {r.assignedOperatorName || 'Unassigned'}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold">{formatCurrency(r.finalFee ?? r.estimatedFee)}</span>
                    <RequestStatusBadge status={r.status} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No requests yet" description="Requests submitted by customers will appear here." />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
