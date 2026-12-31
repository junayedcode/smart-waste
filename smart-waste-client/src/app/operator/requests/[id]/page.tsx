import { notFound } from 'next/navigation';
import { RequestDetail } from '@/components/dashboard/request-detail';
import { OperatorRequestActions } from './_components/operator-request-actions';
import { apiFetch, ApiClientError } from '@/lib/api';
import { getServerCookieHeader } from '@/lib/server-api';
import type { PickupRequest } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function OperatorRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookie = await getServerCookieHeader();
  let request: PickupRequest;
  try {
    request = await apiFetch<PickupRequest>(`/requests/${id}`, { cookie });
  } catch (err) {
    if (err instanceof ApiClientError && (err.status === 404 || err.status === 403)) notFound();
    throw err;
  }

  return (
    <RequestDetail
      initialRequest={request}
      role="operator"
      backHref="/operator/requests"
      actions={(req, refresh) => <OperatorRequestActions request={req} refresh={refresh} />}
    />
  );
}
