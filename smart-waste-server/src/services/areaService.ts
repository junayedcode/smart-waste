import { ServiceAreaModel, type IServiceArea } from '../models/ServiceArea';
import { PickupRequestModel } from '../models/PickupRequest';
import { ApiError } from '../utils/apiError';
import { escapeRegex } from '../utils/domain';
import { buildPaginationMeta } from '../utils/apiResponse';

export async function listAreas(
  query: { page?: number; limit?: number; active?: boolean; search?: string },
  publicOnly = false
) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || (publicOnly ? 50 : 10)));
  const filter: Record<string, unknown> = {};
  if (publicOnly || query.active !== undefined) filter.active = publicOnly ? true : query.active;
  if (query.search) {
    const rx = escapeRegex(query.search);
    filter.$or = [
      { name: { $regex: rx, $options: 'i' } },
      { city: { $regex: rx, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    ServiceAreaModel.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    ServiceAreaModel.countDocuments(filter),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getArea(id: string) {
  const area = await ServiceAreaModel.findById(id).lean();
  if (!area) throw ApiError.notFound('Service area not found');
  return area;
}

export async function createArea(input: Partial<IServiceArea>) {
  return ServiceAreaModel.create(input);
}

export async function updateArea(id: string, input: Partial<IServiceArea>) {
  const area = await ServiceAreaModel.findByIdAndUpdate(id, { $set: input }, {
    new: true,
    runValidators: true,
  }).lean();
  if (!area) throw ApiError.notFound('Service area not found');
  return area;
}

export async function deleteArea(id: string) {
  const area = await ServiceAreaModel.findById(id).lean();
  if (!area) throw ApiError.notFound('Service area not found');
  const hasHistory = await PickupRequestModel.exists({ areaId: area._id });
  if (hasHistory) {
    throw ApiError.conflict('Cannot delete a service area with request history. Deactivate it instead.');
  }
  await ServiceAreaModel.findByIdAndDelete(id);
  return { deleted: true };
}
