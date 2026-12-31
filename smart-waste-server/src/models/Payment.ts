import mongoose, { Schema, type Model, type Types } from 'mongoose';
import type { PaymentStatus } from '../types';
import { PAYMENT_STATUSES } from '../utils/domain';

export interface IPayment {
  _id: Types.ObjectId;
  requestId: Types.ObjectId;
  requestNumber: string;
  customerId: string;
  attemptNumber: number;
  amount: number;
  currency: 'BDT';
  status: PaymentStatus;
  gateway: 'SSLCOMMERZ';
  transactionId: string;
  validatedValId?: string;
  sessionKey?: string;
  gatewayPageUrl?: string;
  gatewayResponse?: Record<string, unknown>;
  failureReason?: string;
  paidAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    requestId: { type: Schema.Types.ObjectId, ref: 'PickupRequest', required: true },
    requestNumber: { type: String, required: true },
    customerId: { type: String, required: true, index: true },
    attemptNumber: { type: Number, required: true, min: 1, default: 1 },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'BDT' },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'PENDING', index: true },
    gateway: { type: String, default: 'SSLCOMMERZ' },
    transactionId: { type: String, required: true, unique: true, sparse: true },
    validatedValId: { type: String, unique: true, sparse: true, select: false },
    sessionKey: String,
    gatewayPageUrl: String,
    gatewayResponse: { type: Schema.Types.Mixed },
    failureReason: String,
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Supports request payment history and retry-count lookups without duplicating
// the partial unique index on requestId below.
paymentSchema.index({ requestId: 1, createdAt: -1 });

// Only one active (PENDING/PAID) payment per request; FAILED attempts can be retried.
paymentSchema.index(
  { requestId: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['PENDING', 'PAID'] } } }
);

export const PaymentModel: Model<IPayment> =
  (mongoose.models.Payment as Model<IPayment>) || mongoose.model<IPayment>('Payment', paymentSchema);
