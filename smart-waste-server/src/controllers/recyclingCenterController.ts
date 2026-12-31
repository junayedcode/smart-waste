import type { Request } from 'express';
import {
  createRecyclingCenter,
  deleteRecyclingCenter,
  getRecyclingCenter,
  listRecyclingCenters,
  updateRecyclingCenter,
} from '../services/recyclingCenterService';
import { asyncHandler } from '../utils/asyncHandler';
import { parsePagination, sendSuccess } from '../utils/apiResponse';

function getQuery(req: Request) {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  const active = req.query.active === 'true' ? true : req.query.active === 'false' ? false : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  return { page, limit, active, search };
}

export const getRecyclingCenters = asyncHandler(async (req, res) => {
  const { items, meta } = await listRecyclingCenters(getQuery(req));
  sendSuccess(res, items, undefined, 200, meta);
});

export const getActiveRecyclingCenters = asyncHandler(async (req, res) => {
  const { items, meta } = await listRecyclingCenters(getQuery(req), true);
  sendSuccess(res, items, undefined, 200, meta);
});

export const getRecyclingCenterById = asyncHandler(async (req, res) => {
  sendSuccess(res, await getRecyclingCenter(req.params.id));
});

export const createRecyclingCenterHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await createRecyclingCenter(req.body), 'Recycling center created successfully', 201);
});

export const updateRecyclingCenterHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await updateRecyclingCenter(req.params.id, req.body), 'Recycling center updated successfully');
});

export const deleteRecyclingCenterHandler = asyncHandler(async (req, res) => {
  await deleteRecyclingCenter(req.params.id);
  sendSuccess(res, { deleted: true }, 'Recycling center deleted successfully');
});
