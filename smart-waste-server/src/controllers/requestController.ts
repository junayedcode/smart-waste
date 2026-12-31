import {
  approveAndAssign,
  cancelRequest,
  collectRequest,
  completeProcessing,
  createRequest,
  getRequest,
  listRequests,
  recordRecycling,
  reassignRequest,
  rejectRequest,
  requestPayment,
  schedulePickup,
  type RequestQuery,
} from '../services/requestService';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/apiError';

function requireUser(req: import('express').Request) {
  if (!req.user) throw ApiError.unauthorized();
  return req.user;
}

function queryFromReq(req: import('express').Request): RequestQuery {
  const q = req.query as Record<string, string | undefined>;
  return {
    page: q.page ? Number(q.page) : undefined,
    limit: q.limit ? Number(q.limit) : undefined,
    sort: q.sort,
    search: q.search,
    status: q.status,
    paymentStatus: q.paymentStatus,
    categoryId: q.categoryId,
    areaId: q.areaId,
    operatorId: q.operatorId,
    customerId: q.customerId,
    from: q.from,
    to: q.to,
  };
}

export const getRequests = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const { items, meta } = await listRequests(user, queryFromReq(req));
  sendSuccess(res, items, undefined, 200, meta);
});

export const getRequestById = asyncHandler(async (req, res) => {
  sendSuccess(res, await getRequest(requireUser(req), req.params.id));
});

export const createRequestHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await createRequest(requireUser(req), req.body), 'Pickup request submitted', 201);
});

export const cancelRequestHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await cancelRequest(requireUser(req), req.params.id, req.body?.reason), 'Request cancelled');
});

export const approveRequestHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await approveAndAssign(requireUser(req), req.params.id, req.body.operatorId), 'Request approved and operator assigned');
});

export const rejectRequestHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await rejectRequest(requireUser(req), req.params.id, req.body.reason), 'Request rejected');
});

export const reassignRequestHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await reassignRequest(requireUser(req), req.params.id, req.body.operatorId), 'Operator reassigned');
});

export const scheduleRequestHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await schedulePickup(requireUser(req), req.params.id, req.body), 'Pickup schedule confirmed');
});

export const collectRequestHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await collectRequest(requireUser(req), req.params.id, req.body), 'Collection recorded and final fee calculated');
});

export const requestPaymentHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await requestPayment(requireUser(req), req.params.id), 'Payment request sent to customer');
});

export const recordRecyclingHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await recordRecycling(requireUser(req), req.params.id, req.body), 'Recycling information recorded');
});

export const completeProcessingHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await completeProcessing(requireUser(req), req.params.id), 'Processing completed');
});
