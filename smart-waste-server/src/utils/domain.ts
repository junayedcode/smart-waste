import crypto from 'crypto';
import { ApiError } from './apiError';

export const REQUEST_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
  'CANCELLED',
] as const;

export const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'FAILED'] as const;

export const TIME_SLOTS = ['Morning (8AM - 12PM)', 'Afternoon (12PM - 4PM)', 'Evening (4PM - 7PM)'] as const;

/** Statuses during which a customer / admin may still cancel (before collection starts). */
export const CANCELLABLE_STATUSES = ['REQUESTED', 'APPROVED', 'SCHEDULED'] as const;

export function generateRequestNumber(date = new Date()): string {
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SW-${ymd}-${random}`;
}

export function generateTransactionId(requestNumber: string): string {
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SWPAY-${requestNumber.replace(/^SW-/, '')}-${suffix}`;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundWeight(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function recyclingWeightsMatch(actualKg: number, recyclableKg: number, nonRecyclableKg: number): boolean {
  return Math.abs(roundWeight(recyclableKg + nonRecyclableKg) - roundWeight(actualKg)) <= 0.001;
}

/** Backend-only fee calculator: uses the price snapshot saved on the request item. */
export function calculateFee(
  items: Array<{ estimatedKg: number; actualKg?: number | null; pricePerKg: number }>,
  basis: 'estimated' | 'actual'
): number {
  const total = items.reduce((sum, item) => {
    const weight = basis === 'estimated' ? item.estimatedKg : (item.actualKg ?? 0);
    return sum + weight * item.pricePerKg;
  }, 0);
  return roundMoney(total);
}

export function assertTransition(from: string, allowed: readonly string[], action: string) {
  if (!allowed.includes(from)) {
    throw ApiError.conflict(`Cannot ${action} a request with status ${from}`);
  }
}
