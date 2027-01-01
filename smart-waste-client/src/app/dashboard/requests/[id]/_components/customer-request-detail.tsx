'use client';

import { RequestDetail } from '@/components/dashboard/request-detail';
import { CustomerRequestActions } from './customer-request-actions';
import type { PickupRequest } from '@/lib/types';

export function CustomerRequestDetail({ initialRequest }: { initialRequest: PickupRequest }) {
  return (
    <RequestDetail
      initialRequest={initialRequest}
      role="customer"
      backHref="/dashboard/requests"
      actions={(req, refresh) => <CustomerRequestActions request={req} refresh={refresh} />}
    />
  );
}
