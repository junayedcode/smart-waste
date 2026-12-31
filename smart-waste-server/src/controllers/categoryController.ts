import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from '../services/categoryService';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { parsePagination } from '../utils/apiResponse';

export const getCategories = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  const active = req.query.active === 'true' ? true : req.query.active === 'false' ? false : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const { items, meta } = await listCategories({ page, limit, active, search });
  sendSuccess(res, items, undefined, 200, meta);
});

export const getCategoryById = asyncHandler(async (req, res) => {
  sendSuccess(res, await getCategory(req.params.id));
});

export const createCategoryHandler = asyncHandler(async (req, res) => {
  const category = await createCategory(req.body);
  sendSuccess(res, category, 'Category created successfully', 201);
});

export const updateCategoryHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, await updateCategory(req.params.id, req.body), 'Category updated successfully');
});

export const deleteCategoryHandler = asyncHandler(async (req, res) => {
  await deleteCategory(req.params.id);
  sendSuccess(res, { deleted: true }, 'Category deleted successfully');
});
