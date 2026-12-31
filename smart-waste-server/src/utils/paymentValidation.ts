import type { IPayment } from '../models/Payment';
import { ApiError } from './apiError';

export interface GatewayValidation {
  status?: string;
  tran_id?: string;
  val_id?: string;
  amount?: string;
  currency?: string;
  store_id?: string;
  error?: string;
}

export interface GatewayTransactionQuery {
  APIConnect?: string;
  element?: GatewayValidation[];
}

export function validateGatewayPayment(
  payment: Pick<IPayment, 'transactionId' | 'amount'>,
  validation: GatewayValidation,
  requestedValId: string,
  expectedStoreId: string
) {
  if (!['VALID', 'VALIDATED'].includes(String(validation.status ?? '').toUpperCase())) {
    throw ApiError.badRequest('Payment could not be verified by the gateway');
  }
  if (!validation.tran_id || validation.tran_id !== payment.transactionId) {
    throw ApiError.badRequest('Transaction ID mismatch during verification');
  }
  if (!validation.val_id || validation.val_id !== requestedValId) {
    throw ApiError.badRequest('Gateway validation ID mismatch');
  }
  if (!validation.store_id || validation.store_id !== expectedStoreId) {
    throw ApiError.badRequest('Store ID mismatch during verification');
  }
  if (!validation.currency || validation.currency.toUpperCase() !== 'BDT') {
    throw ApiError.badRequest('Currency mismatch during verification');
  }

  const amount = Number(validation.amount);
  if (!validation.amount || !Number.isFinite(amount) || Math.abs(amount - payment.amount) > 0.01) {
    throw ApiError.badRequest('Verified payment amount does not match the invoice');
  }
}

export function validateFailedGatewayPayment(
  payment: Pick<IPayment, 'transactionId' | 'amount' | 'gateway'>,
  query: GatewayTransactionQuery
): GatewayValidation {
  if (payment.gateway !== 'SSLCOMMERZ' || query.APIConnect !== 'DONE' || !Array.isArray(query.element)) {
    throw ApiError.badRequest('Payment could not be verified by the gateway');
  }

  const matchingTransactions = query.element.filter((transaction) => transaction.tran_id === payment.transactionId);
  if (matchingTransactions.length === 0) throw ApiError.badRequest('Gateway transaction was not found');

  // If any attempt for this transaction succeeded, it must never be marked failed.
  const successfulTransaction = matchingTransactions.find((transaction) =>
    ['VALID', 'VALIDATED'].includes(String(transaction.status ?? '').toUpperCase())
  );
  if (successfulTransaction) return successfulTransaction;

  const finalFailureStatuses = new Set(['FAILED', 'CANCELLED', 'EXPIRED', 'UNATTEMPTED']);
  for (const transaction of matchingTransactions) {
    if (!finalFailureStatuses.has(String(transaction.status ?? '').toUpperCase())) {
      throw ApiError.conflict('Gateway transaction is not in a final failed state');
    }
    if (!transaction.currency || transaction.currency.toUpperCase() !== 'BDT') {
      throw ApiError.badRequest('Currency mismatch during verification');
    }

    const amount = Number(transaction.amount);
    if (!transaction.amount || !Number.isFinite(amount) || Math.abs(amount - payment.amount) > 0.01) {
      throw ApiError.badRequest('Verified payment amount does not match the invoice');
    }
  }
  return matchingTransactions[0];
}

export function buildPaidPaymentClaim(paymentId: IPayment['_id'], validation: GatewayValidation, paidAt: Date) {
  return {
    filter: { _id: paymentId, status: 'PENDING' as const },
    update: {
      $set: {
        status: 'PAID' as const,
        paidAt,
        validatedValId: validation.val_id,
        gatewayResponse: validation,
      },
      $unset: { failureReason: 1 },
    },
  };
}
