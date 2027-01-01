import {
  createOperator,
  deleteOperator,
  getOperator,
  listActiveOperators,
  listOperators,
  updateOperator,
} from '../services/operatorService';
import { parsePagination, sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/apiError';

export const getOperators = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  const active = req.query.active === 'true' ? true : req.query.active === 'false' ? false : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const { items, meta } = await listOperators({ page, limit, active, search });
  sendSuccess(res, items, undefined, 200, meta);
});

export const getActiveOperators = asyncHandler(async (_req, res) => {
  sendSuccess(res, await listActiveOperators());
});

export const getOperatorById = asyncHandler(async (req, res) => {
  sendSuccess(res, await getOperator(req.params.id));
});

export const createOperatorHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await createOperator(req.body), 'Operator account created successfully', 201);
});

export const updateOperatorHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await updateOperator(req.params.id, req.body), 'Operator updated successfully');
});

export const deleteOperatorHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await deleteOperator(req.params.id), 'Operator deleted successfully');
});

export const getCurrentOperatorOverview = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  sendSuccess(res, await getOperator(req.user.id));
});
