import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/apiError';
import { getAdminStats, getCustomerStats, getOperatorStats } from '../services/statsService';

export const getDashboardStats = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  if (req.user.role === 'admin') return sendSuccess(res, await getAdminStats());
  if (req.user.role === 'operator') return sendSuccess(res, await getOperatorStats(req.user.id));
  return sendSuccess(res, await getCustomerStats(req.user.id));
});

export const getAdminStatsHandler = asyncHandler(async (req, res) => {
  if (req.user?.role !== 'admin') throw ApiError.forbidden();
  sendSuccess(res, await getAdminStats());
});
