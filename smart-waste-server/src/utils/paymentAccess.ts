import type { IPayment } from '../models/Payment';
import type { AuthUser } from '../types';
import { ApiError } from './apiError';

export function assertCustomerOwnsPayment(payment: Pick<IPayment, 'customerId'>, user: AuthUser) {
  if (user.role !== 'customer' || payment.customerId !== user.id) {
    throw ApiError.notFound('Payment not found');
  }
}
