'use client';

import { RequestDetail } from '@/components/dashboard/request-detail';
import { AdminRequestActions } from './admin-request-actions';
import type { PickupRequest } from '@/lib/types';

export function AdminRequestDetail({ initialRequest }: { initialRequest: PickupRequest }) {
  return (
    <RequestDetail
      initialRequest={initialRequest}
      role="admin"
      backHref="/admin/requests"
      actions={(req, refresh) => <AdminRequestActions request={req} refresh={refresh} />}
    />
  );
}
