import { getPublicImpact } from '../services/statsService';
import { listAreas } from '../services/areaService';
import { listCategories } from '../services/categoryService';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const publicCategories = asyncHandler(async (req, res) => {
  const { items, meta } = await listCategories(
    { page: Number(req.query.page) || 1, limit: Number(req.query.limit) || 50 },
    true
  );
  sendSuccess(res, items, undefined, 200, meta);
});

export const publicAreas = asyncHandler(async (req, res) => {
  const { items, meta } = await listAreas(
    { page: Number(req.query.page) || 1, limit: Number(req.query.limit) || 50 },
    true
  );
  sendSuccess(res, items, undefined, 200, meta);
});

export const publicServices = asyncHandler(async (_req, res) => {
  const [categories, areas] = await Promise.all([
    listCategories({ limit: 50 }, true),
    listAreas({ limit: 50 }, true),
  ]);
  sendSuccess(res, {
    categories: categories.items,
    areas: areas.items,
    steps: [
      { title: 'Request a pickup', description: 'Choose your waste categories, estimated weight, service area and preferred slot.' },
      { title: 'Approval & scheduling', description: 'An admin assigns an operator who confirms your pickup time.' },
      { title: 'Collection & weighing', description: 'Your waste is weighed on site and the final fee is calculated from saved prices.' },
      { title: 'Secure payment', description: 'Pay the verified final amount through SSLCommerz.' },
      { title: 'Recycling & completion', description: 'The operator records recyclable weight and completes processing.' },
    ],
  });
});

export const publicImpact = asyncHandler(async (_req, res) => {
  sendSuccess(res, await getPublicImpact());
});
