import { Badge } from '@/components/ui/badge';
import { PAYMENT_STATUS_META, REQUEST_STATUS_META } from '@/lib/format';
import type { PaymentStatus, RequestStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

export function RequestStatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  const meta = REQUEST_STATUS_META[status] || { label: status, short: status, className: 'bg-muted text-muted-foreground' };
  return <Badge variant="outline" className={cn('font-medium', meta.className, className)}>{meta.label}</Badge>;
}

export function PaymentStatusBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  const meta = PAYMENT_STATUS_META[status] || { label: status, className: 'bg-muted' };
  return <Badge variant="outline" className={cn('font-medium', meta.className, className)}>{meta.label}</Badge>;
}
