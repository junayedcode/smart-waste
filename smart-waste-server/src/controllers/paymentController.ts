import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  getPaymentById,
  handleIpn,
  initiatePayment,
  listPayments,
  markPaymentFailed,
  verifyPayment,
} from '../services/paymentService';

export const initiatePaymentHandler = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  const result = await initiatePayment(req.user, req.body.requestId);
  sendSuccess(res, result, 'Payment session created');
});

export const verifyPaymentHandler = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  const tranId = String(req.body.tran_id ?? req.query.tran_id ?? '');
  const valId = String(req.body.val_id ?? req.query.val_id ?? '');
  if (!tranId) throw ApiError.badRequest('Missing tran_id');
  sendSuccess(res, await verifyPayment(req.user, tranId, valId || undefined), 'Payment verified');
});

export const paymentFailedHandler = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  const tranId = String(req.body.tran_id ?? req.query.tran_id ?? '');
  if (!tranId) throw ApiError.badRequest('Missing tran_id');
  const reason = String(req.body.reason ?? req.query.reason ?? 'Payment failed');
  sendSuccess(res, await markPaymentFailed(req.user, tranId, reason), 'Payment failure recorded');
});

export const paymentIpnHandler = asyncHandler(async (req, res) => {
  await handleIpn(req.body as Record<string, unknown>);
  // Always acknowledge IPN so the gateway stops retrying.
  sendSuccess(res, { received: true });
});

export const getPayments = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  const { items, meta } = await listPayments(req.user, {
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 10,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
  });
  sendSuccess(res, items, undefined, 200, meta);
});

export const getPaymentByIdHandler = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  sendSuccess(res, await getPaymentById(req.user, req.params.id));
});
