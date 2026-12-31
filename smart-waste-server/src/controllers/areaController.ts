import { createArea, deleteArea, getArea, listAreas, updateArea } from '../services/areaService';
import { parsePagination, sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getAreas = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  const active = req.query.active === 'true' ? true : req.query.active === 'false' ? false : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const { items, meta } = await listAreas({ page, limit, active, search });
  sendSuccess(res, items, undefined, 200, meta);
});

export const getAreaById = asyncHandler(async (req, res) => {
  sendSuccess(res, await getArea(req.params.id));
});

export const createAreaHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await createArea(req.body), 'Service area created successfully', 201);
});

export const updateAreaHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await updateArea(req.params.id, req.body), 'Service area updated successfully');
});

export const deleteAreaHandler = asyncHandler(async (req, res) => {
  await deleteArea(req.params.id);
  sendSuccess(res, { deleted: true }, 'Service area deleted successfully');
});
