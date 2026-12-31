import Link from 'next/link';
import { ArrowRight, Clock, PlusCircle, Recycle, Wallet, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatsCard } from '@/components/shared/stats-card';
import { RequestStatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/states';
import { MonthlyRequestsChart } from '@/components/shared/charts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatDate, formatWeight, REQUEST_STATUS_META } from '@/lib/format';
import { serverApiFetch } from '@/lib/server-api';
import type { CustomerStats } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function CustomerDashboardPage() {
  const stats = await serverApiFetch<CustomerStats>('/stats').catch(() => null);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Customer dashboard"
        title="Your recycling at a glance"
        description="Track active pickups, upcoming payments and the material you’ve helped divert from landfill."
        action={<Button asChild><Link href="/dashboard/request-pickup"><PlusCircle className="h-4 w-4" /> Request pickup</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard label="Total requests" value={stats?.counts.total ?? 0} hint={`${stats?.counts.requested ?? 0} awaiting review`} icon={Clock} />
        <StatsCard label="In progress" value={(stats?.counts.approved ?? 0) + (stats?.counts.scheduled ?? 0) + (stats?.counts.collected ?? 0)} hint="Approved, scheduled or collected" icon={CheckCircle2} />
        <StatsCard label="Total paid" value={formatCurrency(stats?.totalSpent ?? 0)} hint="Verified SSLCommerz payments" icon={Wallet} />
        <StatsCard label="Recycled" value={formatWeight(stats?.recycledKg ?? 0)} hint="Recorded recyclable weight" icon={Recycle} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <MonthlyRequestsChart data={stats?.monthlySeries ?? []} title="Your pickup activity" />
        </div>
        <Card className="surface-card lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Workflow status</CardTitle>
            <CardDescription>Where your requests stand</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              ['Requested', stats?.counts.requested ?? 0],
              ['Approved', stats?.counts.approved ?? 0],
              ['Scheduled', stats?.counts.scheduled ?? 0],
              ['Awaiting payment', stats?.counts.awaitingPayment ?? 0],
              ['Completed', stats?.counts.completed ?? 0],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold">{value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="surface-card">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base">Recent requests</CardTitle>
            <CardDescription>Your latest pickup submissions</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm"><Link href="/dashboard/requests">View all <ArrowRight className="h-4 w-4" /></Link></Button>
        </CardHeader>
        <CardContent>
          {stats?.recentRequests?.length ? (
            <div className="divide-y">
              {stats.recentRequests.map((r) => (
                <Link
                  key={r._id}
                  href={`/dashboard/requests/${r._id}`}
                  className="flex flex-col gap-2 py-3.5 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold">{r.requestNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.items.map((i) => i.categoryName).join(', ')} · {formatDate(r.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold">{formatCurrency(r.finalFee ?? r.estimatedFee)}</span>
                    <RequestStatusBadge status={r.status} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No pickup requests yet"
              description="Submit your first request to see live status updates here."
              action={<Button asChild size="sm"><Link href="/dashboard/request-pickup">Request a pickup</Link></Button>}
            />
          )}
        </CardContent>
      </Card>

      {stats && (stats.counts.awaitingPayment > 0 || stats.counts.paid > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest-200 bg-forest-50 px-5 py-4 text-sm">
          <p className="text-forest-900">
            <span className="font-semibold">{stats.counts.awaitingPayment}</span> request(s) awaiting payment ·{' '}
            <span className="font-semibold">{stats.counts.completed}</span> completed with status{' '}
            <span className="font-medium">{REQUEST_STATUS_META.COMPLETED.label}</span>
          </p>
          <Button asChild variant="outline" size="sm"><Link href="/dashboard/payments">Manage payments</Link></Button>
        </div>
      )}
    </div>
  );
}
