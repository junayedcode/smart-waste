import type { HydratedDocument } from 'mongoose';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { sslCommerz } from '../config/sslcommerz';
import { PaymentModel, type IPayment } from '../models/Payment';
import { PickupRequestModel } from '../models/PickupRequest';
import { UserModel } from '../models/User';
import type { AuthUser } from '../types';
import { ApiError } from '../utils/apiError';
import { buildPaginationMeta } from '../utils/apiResponse';
import { generateTransactionId, roundMoney } from '../utils/domain';
import { assertCustomerOwnsPayment } from '../utils/paymentAccess';
import {
  buildPaidPaymentClaim,
  validateFailedGatewayPayment,
  validateGatewayPayment,
  type GatewayTransactionQuery,
  type GatewayValidation,
} from '../utils/paymentValidation';
import { createNotification, notifyUsers } from './notificationService';

interface GatewayInitResponse {
  status: string;
  GatewayPageURL?: string;
  sessionkey?: string;
  failedreason?: string;
}

interface GatewayValidationResponse extends GatewayValidation {
  card_type?: string;
  bank_tran_id?: string;
}

interface GatewayTransactionQueryResponse extends GatewayTransactionQuery {}

async function callGatewayInitiation(params: Record<string, string>): Promise<GatewayInitResponse> {
  const body = new URLSearchParams(params);
  const response = await fetch(sslCommerz.initiationUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!response.ok) throw ApiError.serviceUnavailable('Payment gateway initiation failed');
  return (await response.json()) as GatewayInitResponse;
}

async function callGatewayValidation(valId: string): Promise<GatewayValidationResponse> {
  const url = new URL(sslCommerz.validationUrl);
  url.searchParams.set('val_id', valId);
  url.searchParams.set('store_id', sslCommerz.storeId);
  url.searchParams.set('store_passwd', sslCommerz.storePasswd);
  url.searchParams.set('v', '1');
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString(), { method: 'GET' });
  if (!response.ok) throw ApiError.serviceUnavailable('Payment gateway validation failed');
  return (await response.json()) as GatewayValidationResponse;
}

async function callGatewayTransactionQuery(tranId: string): Promise<GatewayTransactionQueryResponse> {
  const url = new URL(`${sslCommerz.baseUrl}/validator/api/merchantTransIDvalidationAPI.php`);
  url.searchParams.set('tran_id', tranId);
  url.searchParams.set('store_id', sslCommerz.storeId);
  url.searchParams.set('store_passwd', sslCommerz.storePasswd);
  url.searchParams.set('v', '1');
  url.searchParams.set('format', 'json');

  const response = await fetch(url.toString(), { method: 'GET' });
  if (!response.ok) throw ApiError.serviceUnavailable('Payment gateway transaction query failed');
  return (await response.json()) as GatewayTransactionQueryResponse;
}

async function markRequestPaid(payment: IPayment) {
  const updatedRequest = await PickupRequestModel.findOneAndUpdate(
    { _id: payment.requestId, customerId: payment.customerId, status: 'AWAITING_PAYMENT' },
    {
      $set: { status: 'PAID', paymentStatus: 'PAID', paidAt: payment.paidAt ?? new Date() },
      $push: {
        timeline: {
          status: 'PAID',
          note: `Payment verified via SSLCommerz (${payment.transactionId})`,
          actorRole: 'system',
          at: new Date(),
        },
      },
    },
    { new: true }
  );
  if (updatedRequest) return;

  const currentRequest = await PickupRequestModel.findById(payment.requestId).lean();
  if (!currentRequest || currentRequest.customerId !== payment.customerId || !['PAID', 'COMPLETED'].includes(currentRequest.status)) {
    throw ApiError.conflict('Could not update the request after payment verification');
  }
}

async function confirmValidPayment(
  payment: HydratedDocument<IPayment>,
  validation: GatewayValidationResponse,
  requestedValId: string
): Promise<HydratedDocument<IPayment>> {
  validateGatewayPayment(payment, validation, requestedValId, sslCommerz.storeId);

  const session = await mongoose.startSession();
  const result: {
    payment: HydratedDocument<IPayment> | null;
    newlyPaid: boolean;
    requestDetails: { customerId: string; requestNumber: string; assignedOperatorId?: string | null } | null;
  } = { payment: null, newlyPaid: false, requestDetails: null };

  try {
    await session.withTransaction(async () => {
      // Reset values because the driver may retry a transaction callback.
      result.payment = null;
      result.newlyPaid = false;
      result.requestDetails = null;

      const currentPayment = await PaymentModel.findById(payment._id).select('+validatedValId').session(session);
      if (!currentPayment) throw ApiError.notFound('Payment not found');
      if (currentPayment.customerId !== payment.customerId) {
        throw ApiError.conflict('Payment ownership does not match the request');
      }

      const request = await PickupRequestModel.findById(currentPayment.requestId).session(session);
      if (!request) throw ApiError.notFound('Related pickup request not found');
      if (request.customerId !== currentPayment.customerId) {
        throw ApiError.conflict('Payment ownership does not match the request');
      }

      if (currentPayment.status === 'PAID' && currentPayment.validatedValId === validation.val_id) {
        if (!['PAID', 'COMPLETED'].includes(request.status)) {
          throw ApiError.conflict('Could not update the request after payment verification');
        }
        result.payment = currentPayment;
        return;
      }
      if (currentPayment.status !== 'PENDING') {
        throw ApiError.conflict('This payment attempt is no longer pending');
      }
      if (request.status !== 'AWAITING_PAYMENT') {
        throw ApiError.conflict('Request is no longer awaiting payment');
      }

      const paymentClaim = buildPaidPaymentClaim(currentPayment._id, validation, new Date());
      const paidPayment = await PaymentModel.findOneAndUpdate(paymentClaim.filter, paymentClaim.update, {
        new: true,
        session,
      });
      if (!paidPayment) throw ApiError.conflict('This payment callback has already been processed');

      const updatedRequest = await PickupRequestModel.findOneAndUpdate(
        { _id: request._id, customerId: request.customerId, status: 'AWAITING_PAYMENT' },
        {
          $set: { status: 'PAID', paymentStatus: 'PAID', paidAt: paidPayment.paidAt ?? new Date() },
          $push: {
            timeline: {
              status: 'PAID',
              note: `Payment verified via SSLCommerz (${paidPayment.transactionId})`,
              actorRole: 'system',
              at: new Date(),
            },
          },
        },
        { new: true, session }
      );
      if (!updatedRequest) throw ApiError.conflict('Could not update the request after payment verification');

      result.payment = paidPayment;
      result.newlyPaid = true;
      result.requestDetails = {
        customerId: request.customerId,
        requestNumber: request.requestNumber,
        assignedOperatorId: request.assignedOperatorId,
      };
    });
  } finally {
    await session.endSession();
  }

  if (!result.payment) throw ApiError.conflict('Payment verification could not be completed');
  if (!result.newlyPaid || !result.requestDetails) return result.payment;

  await notifyUsers([result.requestDetails.customerId], {
    title: 'Payment confirmed',
    message: `Payment of ৳${payment.amount} for ${result.requestDetails.requestNumber} has been verified.`,
    type: 'success',
    link: '/dashboard/payments',
  });
  if (result.requestDetails.assignedOperatorId) {
    await createNotification({
      userId: result.requestDetails.assignedOperatorId,
      title: 'Customer paid — proceed with recycling',
      message: `${result.requestDetails.requestNumber} is paid. Record recycling information and complete processing.`,
      type: 'success',
      link: '/operator/recycling',
    });
  }
  const admins = await UserModel.find({ role: 'admin', isActive: true }).select('_id').lean();
  await notifyUsers(admins.map((a) => String(a._id)), {
    title: 'Payment received',
    message: `৳${payment.amount} received for ${result.requestDetails.requestNumber}.`,
    type: 'success',
    link: '/admin/requests',
  });

  return result.payment;
}

export async function initiatePayment(user: AuthUser, requestId: string) {
  if (!sslCommerz.configured) {
    throw ApiError.serviceUnavailable(
      'SSLCommerz credentials are not configured. Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWD in smart-waste-server/.env (sandbox) to enable payments.'
    );
  }

  const request = await PickupRequestModel.findOne({ _id: requestId, customerId: user.id });
  if (!request) throw ApiError.notFound('Pickup request not found');
  if (request.status !== 'AWAITING_PAYMENT') {
    throw ApiError.conflict('Payment can only be initiated when the request is awaiting payment');
  }
  if (!request.finalFee || request.finalFee <= 0) {
    throw ApiError.conflict('No payable amount has been calculated for this request');
  }

  const activePayment = await PaymentModel.findOne({
    requestId: request._id,
    status: { $in: ['PENDING', 'PAID'] },
  }).lean();
  if (activePayment) {
    if (activePayment.status === 'PAID') throw ApiError.conflict('This request has already been paid');
    throw ApiError.conflict('A payment session is already pending for this request');
  }

  const previousAttempts = await PaymentModel.countDocuments({ requestId: request._id });
  const transactionId = generateTransactionId(request.requestNumber);
  const payment = await PaymentModel.create({
    requestId: request._id,
    requestNumber: request.requestNumber,
    customerId: user.id,
    attemptNumber: previousAttempts + 1,
    amount: roundMoney(request.finalFee),
    status: 'PENDING',
    transactionId,
  });

  // SSLCommerz posts its response to these URLs; the Next.js return handler
  // normalizes POST form data and redirects to the customer-facing result pages.
  const frontendSuccess = `${env.clientUrl}/api/payments/return?type=success`;
  const frontendFail = `${env.clientUrl}/api/payments/return?type=failed`;
  const frontendCancel = `${env.clientUrl}/api/payments/return?type=cancelled`;

  const params: Record<string, string> = {
    store_id: sslCommerz.storeId,
    store_passwd: sslCommerz.storePasswd,
    total_amount: payment.amount.toFixed(2),
    currency: 'BDT',
    tran_id: transactionId,
    success_url: frontendSuccess,
    fail_url: frontendFail,
    cancel_url: frontendCancel,
    ipn_url: `${env.apiUrl}/api/payments/ipn`,
    cus_name: user.name,
    cus_email: user.email,
    cus_add1: request.address.street,
    cus_city: request.address.city || request.areaSnapshot.city,
    cus_country: 'Bangladesh',
    cus_phone: user.phone || '01700000000',
    shipping_method: 'NO',
    product_name: `Waste Pickup ${request.requestNumber}`,
    product_category: 'Recycling Service',
    product_profile: 'general',
    multi_card_name: '',
  };

  try {
    const gateway = await callGatewayInitiation(params);
    if (gateway.status?.toUpperCase() !== 'SUCCESS' || !gateway.GatewayPageURL) {
      throw new Error(gateway.failedreason || 'Gateway did not return a payment URL');
    }
    payment.sessionKey = gateway.sessionkey;
    payment.gatewayPageUrl = gateway.GatewayPageURL;
    await payment.save();

    request.paymentStatus = 'PENDING';
    request.timeline.push({
      status: 'AWAITING_PAYMENT',
      note: `Payment session ${transactionId} initiated`,
      actorId: user.id,
      actorRole: user.role,
      at: new Date(),
    });
    await request.save();

    return { gatewayPageUrl: gateway.GatewayPageURL, payment };
  } catch (err) {
    payment.status = 'FAILED';
    payment.failureReason = err instanceof Error ? err.message : 'Gateway initiation failed';
    await payment.save();
    request.paymentStatus = 'FAILED';
    await request.save();
    throw ApiError.serviceUnavailable(`Could not initiate payment: ${payment.failureReason}`);
  }
}

/** Only a server-side gateway validation can mark a payment as PAID. */
export async function verifyPayment(user: AuthUser, tranId: string, valId?: string) {
  if (!sslCommerz.configured) throw ApiError.serviceUnavailable('SSLCommerz is not configured');
  const payment = await PaymentModel.findOne({ transactionId: tranId }).select('+validatedValId');
  if (!payment) throw ApiError.notFound('Transaction not found');
  assertCustomerOwnsPayment(payment, user);
  if (payment.status === 'PAID') {
    await markRequestPaid(payment);
    return payment;
  }
  if (valId) {
    const validation = await callGatewayValidation(valId);
    return confirmValidPayment(payment, validation, valId);
  }

  // Localhost/common case: gateway browser return reached the app but webhook (IPN)
  // cannot reach the local server. Verify server-side via merchant transaction query.
  return resolveGatewayPaymentOutcome(payment);
}

export async function markPaymentFailed(user: AuthUser, tranId: string, _reason: string) {
  if (!sslCommerz.configured) throw ApiError.serviceUnavailable('SSLCommerz is not configured');
  const payment = await PaymentModel.findOne({ transactionId: tranId }).select('+validatedValId');
  if (!payment) throw ApiError.notFound('Payment not found');
  assertCustomerOwnsPayment(payment, user);
  if (payment.status === 'PAID') {
    await markRequestPaid(payment);
    return payment;
  }

  return resolveGatewayPaymentOutcome(payment);
}

async function resolveGatewayPaymentOutcome(payment: HydratedDocument<IPayment>) {
  const query = await callGatewayTransactionQuery(payment.transactionId);
  const transaction = validateFailedGatewayPayment(payment, query);
  if (['VALID', 'VALIDATED'].includes(String(transaction.status ?? '').toUpperCase())) {
    if (!transaction.val_id) throw ApiError.badRequest('Gateway validation ID is missing');
    const validation = await callGatewayValidation(transaction.val_id);
    return confirmValidPayment(payment, validation, transaction.val_id);
  }
  return markPendingPaymentFailed(payment, String(transaction.status).toLowerCase());
}

async function markPendingPaymentFailed(payment: HydratedDocument<IPayment>, reason: string) {
  const updatedPayment = await PaymentModel.findOneAndUpdate(
    { _id: payment._id, status: 'PENDING' },
    { $set: { status: 'FAILED', failureReason: reason } },
    { new: true }
  );
  if (!updatedPayment) return PaymentModel.findById(payment._id);
  await PickupRequestModel.updateOne(
    { _id: payment.requestId, status: 'AWAITING_PAYMENT' },
    {
      $set: { paymentStatus: 'FAILED' },
      $push: {
        timeline: {
          status: 'AWAITING_PAYMENT',
          note: `Payment ${reason.toLowerCase()}. You may retry.`,
          actorRole: 'system',
          at: new Date(),
        },
      },
    }
  );
  return updatedPayment;
}

export async function handleIpn(payload: Record<string, unknown>) {
  const tranId = String(payload.tran_id ?? '');
  const valId = String(payload.val_id ?? '');
  if (!tranId) throw ApiError.badRequest('Missing IPN transaction identifiers');

  const payment = await PaymentModel.findOne({ transactionId: tranId }).select('+validatedValId');
  if (!payment) throw ApiError.notFound('Transaction not found');
  if (payment.status === 'PAID') {
    await markRequestPaid(payment);
    return payment;
  }

  const status = String(payload.status ?? '').toUpperCase();
  if (['FAILED', 'CANCELLED', 'EXPIRED', 'UNATTEMPTED'].includes(status)) {
    return resolveGatewayPaymentOutcome(payment);
  }

  if (!valId) throw ApiError.badRequest('Missing IPN validation ID (val_id)');

  const validation = await callGatewayValidation(valId);
  return confirmValidPayment(payment, validation, valId);
}

export async function listPayments(
  user: AuthUser,
  query: { page?: number; limit?: number; status?: string; search?: string }
) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const filter: Record<string, unknown> = {};

  if (user.role === 'customer') {
    filter.customerId = user.id;
  } else if (user.role === 'operator') {
    const requests = await PickupRequestModel.find({ assignedOperatorId: user.id }).select('_id').lean();
    filter.requestId = { $in: requests.map((r) => r._id) };
  }
  if (query.status) filter.status = query.status;
  if (query.search) {
    filter.$or = [
      { requestNumber: { $regex: query.search, $options: 'i' } },
      { transactionId: { $regex: query.search, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    PaymentModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    PaymentModel.countDocuments(filter),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getPaymentById(user: AuthUser, id: string) {
  const payment = await PaymentModel.findById(id).lean();
  if (!payment) throw ApiError.notFound('Payment not found');
  if (user.role === 'customer' && payment.customerId !== user.id) {
    throw ApiError.notFound('Payment not found');
  }
  if (user.role === 'operator') {
    const request = await PickupRequestModel.findOne({
      _id: payment.requestId,
      assignedOperatorId: user.id,
    }).lean();
    if (!request) throw ApiError.notFound('Payment not found');
  }
  return payment;
}
