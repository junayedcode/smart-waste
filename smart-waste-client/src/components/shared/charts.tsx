'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  ComposedChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatMonth, REQUEST_STATUS_META } from '@/lib/format';
import type { MonthlyPoint, StatusCount } from '@/lib/types';

const CHART_COLORS = ['#205c3c', '#5a936b', '#a5bb8c', '#c59b63', '#bd7551', '#728e85', '#91a99c', '#d6dfc9', '#9a9e8b'];

export function MonthlyRequestsChart({
  data,
  title = 'Monthly requests',
  description = 'Pickup requests created over the last 6 months',
  showRevenue = false,
  showWeight = false,
}: {
  data: MonthlyPoint[];
  title?: string;
  description?: string;
  showRevenue?: boolean;
  showWeight?: boolean;
}) {
  const chartData = data.map((d) => ({ ...d, label: formatMonth(d.month) }));
  return (
    <Card className="surface-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="h-64 pt-4">
        <ResponsiveContainer width="100%" height="100%">
          {showRevenue || showWeight ? (
            <ComposedChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE4" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(value, name) => {
                  if (name === 'revenue') return [formatCurrency(Number(value)), 'Revenue'];
                  if (name === 'weightKg') return [`${Number(value).toFixed(2)} kg`, 'Collected weight'];
                  return [Number(value), 'Requests'];
                }}
                contentStyle={{ borderRadius: 10, border: '1px solid #E5ECE4', fontSize: 12 }}
              />
              <Legend formatter={(v) => (v === 'revenue' ? 'Revenue (BDT)' : v === 'weightKg' ? 'Collected kg' : 'Requests')} />
              <Bar yAxisId="left" dataKey="requests" fill="#205c3c" radius={[6, 6, 0, 0]} maxBarSize={34} />
              {showRevenue && <Line yAxisId="right" type="monotone" dataKey="revenue" stroke="#c59b63" strokeWidth={2.5} dot={{ r: 3 }} />}
              {showWeight && <Line yAxisId="right" type="monotone" dataKey="weightKg" stroke="#5a936b" strokeWidth={2.5} dot={{ r: 3 }} />}
            </ComposedChart>
          ) : (
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE4" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5ECE4', fontSize: 12 }} />
              <Bar dataKey="requests" name="Requests" fill="#205c3c" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function MonthlyCollectionChart({ data }: { data: MonthlyPoint[] }) {
  const chartData = data.map((point) => ({ ...point, label: formatMonth(point.month) }));
  return (
    <Card className="surface-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Monthly collections</CardTitle>
        <CardDescription>Actual collected waste weight over the last 6 months</CardDescription>
      </CardHeader>
      <CardContent className="h-64 pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE4" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} />
            <Tooltip formatter={(value) => [`${Number(value).toFixed(2)} kg`, 'Collected']} contentStyle={{ borderRadius: 10, border: '1px solid #E5ECE4', fontSize: 12 }} />
            <Bar dataKey="collectedKg" name="Collected kg" fill="#205c3c" radius={[6, 6, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function StatusDistributionChart({ data }: { data: StatusCount[] }) {
  const rows = data.map((d) => ({
    name: REQUEST_STATUS_META[d.status as keyof typeof REQUEST_STATUS_META]?.label || d.status,
    value: d.count,
  }));
  return (
    <Card className="surface-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Request statuses</CardTitle>
        <CardDescription>Distribution across the workflow</CardDescription>
      </CardHeader>
      <CardContent className="h-64 pt-2">
        {rows.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No requests yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={rows} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2}>
                {rows.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5ECE4', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function CategoryDistributionChart({
  data,
}: {
  data: Array<{ name: string; count: number; weightKg: number }>;
}) {
  return (
    <Card className="surface-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Waste by category</CardTitle>
        <CardDescription>Most requested material streams</CardDescription>
      </CardHeader>
      <CardContent className="h-64 pt-4">
        {data.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No category data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE4" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 11, fill: '#4B5C4E' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5ECE4', fontSize: 12 }} />
              <Bar dataKey="count" name="Requests" fill="#5a936b" radius={[0, 6, 6, 0]} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function AreaCollectionChart({
  data,
}: {
  data: Array<{ name: string; requests: number; collectedKg: number }>;
}) {
  return (
    <Card className="surface-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Collections by area</CardTitle>
        <CardDescription>Actual collected weight and request count by service area</CardDescription>
      </CardHeader>
      <CardContent className="h-64 pt-4">
        {data.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No area collection data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE4" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 11, fill: '#4B5C4E' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5ECE4', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="collectedKg" name="Collected kg" fill="#205c3c" radius={[0, 6, 6, 0]} />
              <Bar dataKey="requests" name="Requests" fill="#c59b63" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function RecyclingCenterPerformanceChart({
  data,
}: {
  data: Array<{ name: string; recyclableKg: number; nonRecyclableKg: number }>;
}) {
  return (
    <Card className="surface-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Recycling center performance</CardTitle>
        <CardDescription>Recyclable and non-recyclable material recorded at each center</CardDescription>
      </CardHeader>
      <CardContent className="h-64 pt-4">
        {data.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No recycling center records yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE4" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#4B5C4E' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7A6E' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5ECE4', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="recyclableKg" name="Recyclable kg" stackId="weight" fill="#205c3c" />
              <Bar dataKey="nonRecyclableKg" name="Non-recyclable kg" stackId="weight" fill="#c59b63" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function WasteBreakdownChart({ recyclableKg, nonRecyclableKg }: { recyclableKg: number; nonRecyclableKg: number }) {
  const rows = [
    { name: 'Recyclable', value: recyclableKg },
    { name: 'Non-recyclable', value: nonRecyclableKg },
  ].filter((row) => row.value > 0);

  return (
    <Card className="surface-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Recycled vs non-recycled</CardTitle>
        <CardDescription>Actual processed weights across recorded collections</CardDescription>
      </CardHeader>
      <CardContent className="h-64 pt-2">
        {rows.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No recycling weights recorded yet</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={rows} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2}>
                <Cell fill="#205c3c" />
                <Cell fill="#c59b63" />
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E5ECE4', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

