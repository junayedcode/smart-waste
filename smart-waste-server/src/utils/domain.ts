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


export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const TIME_SLOT_START_HOURS: Record<(typeof TIME_SLOTS)[number], number> = {
  'Morning (8AM - 12PM)': 8,
  'Afternoon (12PM - 4PM)': 12,
  'Evening (4PM - 7PM)': 16,
};

export const TIME_SLOT_END_HOURS: Record<(typeof TIME_SLOTS)[number], number> = {
  'Morning (8AM - 12PM)': 12,
  'Afternoon (12PM - 4PM)': 16,
  'Evening (4PM - 7PM)': 19,
};

const DHAKA_OFFSET_MINUTES = 6 * 60;

export function scheduledPickupAtForSlot(date: Date, slot: (typeof TIME_SLOTS)[number]): Date {
  const startHour = TIME_SLOT_START_HOURS[slot];
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const d = date.getUTCDate();
  // slot start in UTC+6, stored as UTC instant
  return new Date(Date.UTC(y, m, d, startHour - 6, 0, 0, 0));
}

export function slotEndForDate(date: Date, slot: (typeof TIME_SLOTS)[number]): Date {
  const endHour = TIME_SLOT_END_HOURS[slot];
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const d = date.getUTCDate();
  return new Date(Date.UTC(y, m, d, endHour - 6, 0, 0, 0));
}

export function isSlotEnded(date: Date, slot: (typeof TIME_SLOTS)[number], now = new Date()): boolean {
  return slotEndForDate(date, slot).getTime() <= now.getTime();
}
