'use client';

import { RequestDetail } from '@/components/dashboard/request-detail';
import { OperatorRequestActions } from './operator-request-actions';
import type { PickupRequest } from '@/lib/types';

export function OperatorRequestDetail({ initialRequest }: { initialRequest: PickupRequest }) {
  return (
    <RequestDetail
      initialRequest={initialRequest}
      role="operator"
      backHref="/operator/requests"
      actions={(req, refresh) => <OperatorRequestActions request={req} refresh={refresh} />}
    />
  );
}
