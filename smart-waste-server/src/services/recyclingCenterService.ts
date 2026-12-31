import { PickupRequestModel } from '../models/PickupRequest';
import { RecyclingCenterModel, type IRecyclingCenter } from '../models/RecyclingCenter';
import { ApiError } from '../utils/apiError';
import { buildPaginationMeta } from '../utils/apiResponse';

type RecyclingCenterQuery = {
  page?: number;
  limit?: number;
  active?: boolean;
  search?: string;
};

export async function listRecyclingCenters(query: RecyclingCenterQuery = {}, activeOnly = false) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || (activeOnly ? 50 : 10)));
  const filter: Record<string, unknown> = {};

  if (activeOnly || query.active !== undefined) filter.active = activeOnly ? true : query.active;
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { city: { $regex: query.search, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    RecyclingCenterModel.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    RecyclingCenterModel.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getRecyclingCenter(id: string) {
  const center = await RecyclingCenterModel.findById(id).lean();
  if (!center) throw ApiError.notFound('Recycling center not found');
  return center;
}

export async function createRecyclingCenter(input: Partial<IRecyclingCenter>) {
  return RecyclingCenterModel.create(input);
}

export async function updateRecyclingCenter(id: string, input: Partial<IRecyclingCenter>) {
  const center = await RecyclingCenterModel.findByIdAndUpdate(id, { $set: input }, {
    new: true,
    runValidators: true,
  }).lean();
  if (!center) throw ApiError.notFound('Recycling center not found');
  return center;
}

export async function deleteRecyclingCenter(id: string) {
  const center = await RecyclingCenterModel.findById(id).lean();
  if (!center) throw ApiError.notFound('Recycling center not found');

  const hasHistory = await PickupRequestModel.exists({ 'items.recyclingCenterId': center._id });
  if (hasHistory) {
    throw ApiError.conflict('Cannot delete a recycling center with processing history. Deactivate it instead.');
  }

  await RecyclingCenterModel.findByIdAndDelete(id);
  return { deleted: true };
}
