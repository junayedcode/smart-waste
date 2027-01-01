import Link from 'next/link';
import { Activity, ArrowRight, Clock, PlusCircle, Wallet, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatsCard } from '@/components/shared/stats-card';
import { RequestStatusBadge } from '@/components/shared/status-badge';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { MonthlyRequestsChart } from '@/components/shared/charts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatDate, formatWeight, REQUEST_STATUS_META } from '@/lib/format';
import { serverApiFetch } from '@/lib/server-api';
import type { CustomerStats } from '@/lib/types';
import { AIAssistant } from '@/components/shared/ai-assistant';

export const dynamic = 'force-dynamic';

export default async function CustomerDashboardPage() {
  const stats = await serverApiFetch<CustomerStats>('/stats').catch(() => null);

  if (!stats) {
    return (
      <div className="space-y-7">
        <PageHeader eyebrow="Customer dashboard" title="Your recycling at a glance" description="Track your pickups and payments." />
        <ErrorState message="Could not load your dashboard data. Refresh the page to try again." />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Customer dashboard"
        title="Your recycling at a glance"
        description="Track active pickups, upcoming payments and the material you’ve helped divert from landfill."
        action={<Button asChild><Link href="/dashboard/request-pickup"><PlusCircle className="h-4 w-4" /> Request pickup</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatsCard label="Total requests" value={stats.counts.total} hint="All requests on your account" icon={Clock} />
        <StatsCard label="Pending requests" value={stats.counts.pending} hint={`${stats.counts.requested} awaiting review`} icon={Clock} />
        <StatsCard label="Scheduled" value={stats.counts.scheduled} hint="Confirmed pickup appointments" icon={Activity} />
        <StatsCard label="Completed" value={stats.counts.completed} hint="Requests fully processed" icon={CheckCircle2} />
        <StatsCard label="Total collected (kg)" value={formatWeight(stats.collectedKg)} hint={`${formatWeight(stats.recycledKg)} recyclable recorded`} icon={Activity} />
        <StatsCard label="Paid amount" value={formatCurrency(stats.totalSpent)} hint={`${stats.paymentCount} verified payment(s)`} icon={Wallet} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <MonthlyRequestsChart data={stats.monthlySeries} title="Your pickup activity" />
        </div>
        <Card className="surface-card lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Workflow status</CardTitle>
            <CardDescription>Where your requests stand</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              ['Requested', stats.counts.requested],
              ['Approved', stats.counts.approved],
              ['Scheduled', stats.counts.scheduled],
              ['Awaiting payment', stats.counts.awaitingPayment],
              ['Completed', stats.counts.completed],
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
          {stats.recentRequests.length ? (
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

      <Card className="surface-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Activity className="h-4 w-4 text-primary" /> Recent activities</CardTitle>
          <CardDescription>Latest updates to your pickup requests</CardDescription>
        </CardHeader>
        <CardContent>
          {stats.recentActivities.length ? (
            <ol className="divide-y">
              {stats.recentActivities.map((activity, index) => (
                <li key={`${activity.requestId}-${activity.at}-${index}`} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <div>
                      <Link href={`/dashboard/requests/${activity.requestId}`} className="text-sm font-semibold text-primary hover:underline">
                        {activity.requestNumber}
                      </Link>
                      <p className="text-sm text-muted-foreground">{activity.note}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pl-5 sm:pl-0">
                    <RequestStatusBadge status={activity.status} />
                    <span className="text-xs text-muted-foreground">{formatDate(activity.at, true)}</span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No recent activity" description="Updates will appear here as your requests move through collection." />
          )}
        </CardContent>
      </Card>

      {(stats.counts.awaitingPayment > 0 || stats.counts.paid > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest-200 bg-forest-50 px-5 py-4 text-sm">
          <p className="text-forest-900">
            <span className="font-semibold">{stats.counts.awaitingPayment}</span> request(s) awaiting payment ·{' '}
            <span className="font-semibold">{stats.counts.completed}</span> completed with status{' '}
            <span className="font-medium">{REQUEST_STATUS_META.COMPLETED.label}</span>
          </p>
          <Button asChild variant="outline" size="sm"><Link href="/dashboard/payments">Manage payments</Link></Button>
        </div>
      )}
      <AIAssistant />
    </div>
  );
}
