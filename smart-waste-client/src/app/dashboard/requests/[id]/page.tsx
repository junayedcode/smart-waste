import { notFound } from 'next/navigation';
import { CustomerRequestDetail } from './_components/customer-request-detail';
import { apiFetch, ApiClientError } from '@/lib/api';
import { getServerCookieHeader } from '@/lib/server-api';
import type { PickupRequest } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function CustomerRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookie = await getServerCookieHeader();

  let request: PickupRequest;
  try {
    request = await apiFetch<PickupRequest>(`/requests/${id}`, { cookie });
  } catch (err) {
    if (err instanceof ApiClientError && (err.status === 404 || err.status === 403)) notFound();
    throw err;
  }

  return <CustomerRequestDetail initialRequest={request} />;
}
