import type { PaymentStatus, RequestStatus } from './types';

export function formatCurrency(amount?: number | null): string {
  if (amount === null || amount === undefined) return '—';
  return `৳${Number(amount).toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;
}

export function formatWeight(kg?: number | null): string {
  if (kg === null || kg === undefined) return '—';
  return `${Number(kg).toLocaleString('en-BD', { maximumFractionDigits: 2 })} kg`;
}

export function formatDate(value?: string | Date | null, withTime = false): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function formatMonth(month: string): string {
  const [year, m] = month.split('-');
  const date = new Date(Number(year), Number(m) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export const REQUEST_STATUS_META: Record<
  RequestStatus,
  { label: string; className: string; short: string }
> = {
  REQUESTED: { label: 'Requested', short: 'Requested', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  APPROVED: { label: 'Approved', short: 'Approved', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  REJECTED: { label: 'Rejected', short: 'Rejected', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  SCHEDULED: { label: 'Scheduled', short: 'Scheduled', className: 'bg-violet-50 text-violet-700 border-violet-200' },
  COLLECTED: { label: 'Collected', short: 'Collected', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  AWAITING_PAYMENT: { label: 'Awaiting Payment', short: 'Awaiting Pay', className: 'bg-orange-50 text-orange-800 border-orange-200' },
  PAID: { label: 'Paid', short: 'Paid', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  COMPLETED: { label: 'Completed', short: 'Completed', className: 'bg-forest-100 text-forest-800 border-forest-200' },
  CANCELLED: { label: 'Cancelled', short: 'Cancelled', className: 'bg-stone-100 text-stone-600 border-stone-200' },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; className: string }> = {
  UNPAID: { label: 'Unpaid', className: 'bg-stone-100 text-stone-700 border-stone-200' },
  PENDING: { label: 'Pending', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  PAID: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FAILED: { label: 'Failed', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const TIME_SLOTS = [
  'Morning (8AM - 12PM)',
  'Afternoon (12PM - 4PM)',
  'Evening (4PM - 7PM)',
] as const;
