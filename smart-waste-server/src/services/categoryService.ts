import { CategoryModel, type ICategory } from '../models/Category';
import { PickupRequestModel } from '../models/PickupRequest';
import { ApiError } from '../utils/apiError';
import { escapeRegex } from '../utils/domain';
import { buildPaginationMeta } from '../utils/apiResponse';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function listCategories(
  query: { page?: number; limit?: number; active?: boolean; search?: string },
  publicOnly = false
) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || (publicOnly ? 50 : 10)));
  const filter: Record<string, unknown> = {};
  if (publicOnly || query.active !== undefined) filter.active = publicOnly ? true : query.active;
  if (query.search) filter.name = { $regex: escapeRegex(query.search), $options: 'i' };

  const [items, total] = await Promise.all([
    CategoryModel.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    CategoryModel.countDocuments(filter),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getCategory(id: string) {
  const category = await CategoryModel.findById(id).lean();
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

export async function createCategory(input: Partial<ICategory>) {
  const slug = slugify(input.name ?? '');
  if (!slug) throw ApiError.badRequest('Category name must contain alphanumeric characters');
  return CategoryModel.create({ ...input, slug });
}

export async function updateCategory(id: string, input: Partial<ICategory>) {
  const update = { ...input };
  if (input.name) update.slug = slugify(input.name);
  const category = await CategoryModel.findByIdAndUpdate(id, { $set: update }, {
    new: true,
    runValidators: true,
  }).lean();
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

export async function deleteCategory(id: string) {
  const category = await CategoryModel.findById(id).lean();
  if (!category) throw ApiError.notFound('Category not found');
  const hasHistory = await PickupRequestModel.exists({ 'items.categoryId': category._id });
  if (hasHistory) {
    throw ApiError.conflict('Cannot delete a category that appears in collection or payment history. Deactivate it instead.');
  }
  await CategoryModel.findByIdAndDelete(id);
  return { deleted: true };
}
