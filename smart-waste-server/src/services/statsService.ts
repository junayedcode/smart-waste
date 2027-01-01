import type { PipelineStage } from 'mongoose';
import { CategoryModel } from '../models/Category';
import { PaymentModel } from '../models/Payment';
import { PickupRequestModel } from '../models/PickupRequest';
import { ServiceAreaModel } from '../models/ServiceArea';
import { UserModel } from '../models/User';

function lastSixMonths(): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push(d.toISOString().slice(0, 7));
  }
  return months;
}

function fillMonthly<T extends { month: string }>(months: string[], rows: T[], keys: Array<keyof T>): Array<Record<string, unknown>> {
  const map = new Map(rows.map((r) => [r.month, r]));
  return months.map((month) => {
    const base: Record<string, unknown> = { month };
    for (const key of keys) base[String(key)] = 0;
    const found = map.get(month);
    if (found) for (const key of keys) base[String(key)] = found[key] ?? 0;
    return base;
  });
}

export function buildAreaCollectionPipeline(): PipelineStage[] {
  return [
    { $addFields: { actualWeightKg: { $sum: { $ifNull: ['$items.actualKg', []] } } } },
    {
      $group: {
        _id: '$areaSnapshot.name',
        requests: { $sum: 1 },
        collectedKg: { $sum: '$actualWeightKg' },
      },
    },
    { $project: { _id: 0, name: '$_id', requests: 1, collectedKg: 1 } },
    { $sort: { collectedKg: -1 } },
  ];
}

export function buildRecyclingCenterPerformancePipeline(): PipelineStage[] {
  return [
    { $unwind: '$items' },
    { $match: { 'items.recyclingCenterId': { $ne: null } } },
    {
      $group: {
        _id: '$items.recyclingCenterId',
        name: { $first: '$items.recyclingCenterName' },
        records: { $sum: 1 },
        processedRecords: {
          $sum: { $cond: [{ $eq: ['$items.processingStatus', 'PROCESSED'] }, 1, 0] },
        },
        collectedKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
        recyclableKg: { $sum: { $ifNull: ['$items.recyclableKg', 0] } },
        nonRecyclableKg: { $sum: { $ifNull: ['$items.nonRecyclableKg', 0] } },
      },
    },
    { $project: { _id: 0, name: 1, records: 1, processedRecords: 1, collectedKg: 1, recyclableKg: 1, nonRecyclableKg: 1 } },
    { $sort: { collectedKg: -1 } },
  ];
}

export function buildMonthlyCollectionPipeline(since: Date): PipelineStage[] {
  return [
    { $match: { collectedAt: { $gte: since } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$collectedAt' } },
        collectedKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
      },
    },
    { $project: { _id: 0, month: '$_id', collectedKg: 1 } },
  ];
}

export async function getAdminStats() {
  const months = lastSixMonths();
  const sixMonthsAgo = new Date(`${months[0]}-01T00:00:00.000Z`);

  const [
    usersAgg,
    requestAgg,
    statusAgg,
    wasteAgg,
    revenueAgg,
    monthlyRequests,
    monthlyRevenue,
    categoryAgg,
    areaAgg,
    recyclingCenterAgg,
    monthlyCollections,
    recentRequests,
  ] = await Promise.all([
    UserModel.aggregate<{ _id: string; count: number }>([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    PickupRequestModel.aggregate<{ total: number; estimatedFee: number }>([
      { $group: { _id: null, total: { $sum: 1 }, estimatedFee: { $sum: '$estimatedFee' } } },
    ]),
    PickupRequestModel.aggregate<{ _id: string; count: number }>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    PickupRequestModel.aggregate<{ collectedKg: number; recyclableKg: number; nonRecyclableKg: number }>([
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          collectedKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
          recyclableKg: { $sum: { $ifNull: ['$items.recyclableKg', 0] } },
          nonRecyclableKg: { $sum: { $ifNull: ['$items.nonRecyclableKg', 0] } },
        },
      },
    ]),
    PaymentModel.aggregate<{ revenue: number; paidCount: number }>([
      { $match: { status: 'PAID' } },
      { $group: { _id: null, revenue: { $sum: '$amount' }, paidCount: { $sum: 1 } } },
    ]),
    PickupRequestModel.aggregate<{ month: string; requests: number }>([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, requests: { $sum: 1 } } },
      { $project: { _id: 0, month: '$_id', requests: 1 } },
    ]),
    PaymentModel.aggregate<{ month: string; revenue: number }>([
      { $match: { status: 'PAID', paidAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } }, revenue: { $sum: '$amount' } } },
      { $project: { _id: 0, month: '$_id', revenue: 1 } },
    ]),
    PickupRequestModel.aggregate<{ name: string; count: number; weightKg: number }>([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.categoryName',
          count: { $sum: 1 },
          weightKg: { $sum: { $ifNull: ['$items.actualKg', '$items.estimatedKg'] } },
        },
      },
      { $project: { _id: 0, name: '$_id', count: 1, weightKg: 1 } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    PickupRequestModel.aggregate<{ name: string; requests: number; collectedKg: number }>(buildAreaCollectionPipeline()),
    PickupRequestModel.aggregate<{
      name: string;
      records: number;
      processedRecords: number;
      collectedKg: number;
      recyclableKg: number;
      nonRecyclableKg: number;
    }>(buildRecyclingCenterPerformancePipeline()),
    PickupRequestModel.aggregate<{ month: string; collectedKg: number }>(buildMonthlyCollectionPipeline(sixMonthsAgo)),
    PickupRequestModel.find().sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  const roleMap = new Map(usersAgg.map((u) => [u._id, u.count]));
  const monthlySeries = fillMonthly(months, monthlyRequests, ['requests']).map((row, i) => ({
    ...row,
    revenue: monthlyRevenue.find((m) => m.month === months[i])?.revenue ?? 0,
    collectedKg: monthlyCollections.find((m) => m.month === months[i])?.collectedKg ?? 0,
  }));

  return {
    counts: {
      customers: roleMap.get('customer') ?? 0,
      operators: roleMap.get('operator') ?? 0,
      admins: roleMap.get('admin') ?? 0,
      requests: requestAgg[0]?.total ?? 0,
      paidPayments: revenueAgg[0]?.paidCount ?? 0,
      revenue: revenueAgg[0]?.revenue ?? 0,
      totalWasteKg: wasteAgg[0]?.collectedKg ?? 0,
      recycledWasteKg: wasteAgg[0]?.recyclableKg ?? 0,
      nonRecyclableKg: wasteAgg[0]?.nonRecyclableKg ?? 0,
    },
    statusDistribution: statusAgg.map((s) => ({ status: s._id, count: s.count })),
    categoryDistribution: categoryAgg,
    areaDistribution: areaAgg,
    recyclingCenterPerformance: recyclingCenterAgg,
    monthlySeries,
    recentRequests,
    activeCategories: await CategoryModel.countDocuments({ active: true }),
    activeAreas: await ServiceAreaModel.countDocuments({ active: true }),
  };
}

export async function getCustomerStats(userId: string) {
  const months = lastSixMonths();
  const sixMonthsAgo = new Date(`${months[0]}-01T00:00:00.000Z`);

  const [statusAgg, collectedAgg, paymentAgg, monthlyRequests, recentRequests, recentActivities] = await Promise.all([
    PickupRequestModel.aggregate<{ _id: string; count: number }>([
      { $match: { customerId: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    PickupRequestModel.aggregate<{ recyclableKg: number; collectedKg: number }>([
      { $match: { customerId: userId } },
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          recyclableKg: { $sum: { $ifNull: ['$items.recyclableKg', 0] } },
          collectedKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
        },
      },
    ]),
    PaymentModel.aggregate<{ totalSpent: number; count: number }>([
      { $match: { customerId: userId } },
      {
        $group: {
          _id: null,
          totalSpent: { $sum: { $cond: [{ $eq: ['$status', 'PAID'] }, '$amount', 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
    PickupRequestModel.aggregate<{ month: string; requests: number }>([
      { $match: { customerId: userId, createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, requests: { $sum: 1 } } },
      { $project: { _id: 0, month: '$_id', requests: 1 } },
    ]),
    PickupRequestModel.find({ customerId: userId }).sort({ createdAt: -1 }).limit(5).lean(),
    PickupRequestModel.aggregate<{
      requestId: string;
      requestNumber: string;
      status: string;
      note: string;
      at: Date;
    }>([
      { $match: { customerId: userId } },
      { $unwind: '$timeline' },
      { $sort: { 'timeline.at': -1 } },
      { $limit: 8 },
      {
        $project: {
          _id: 0,
          requestId: { $toString: '$_id' },
          requestNumber: 1,
          status: '$timeline.status',
          note: '$timeline.note',
          at: '$timeline.at',
        },
      },
    ]),
  ]);

  const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
  const total = statusAgg.reduce((sum, s) => sum + s.count, 0);
  const completed = statusMap.get('COMPLETED') ?? 0;
  const closed = (statusMap.get('CANCELLED') ?? 0) + (statusMap.get('REJECTED') ?? 0);
  return {
    counts: {
      total,
      pending: Math.max(0, total - completed - closed),
      requested: statusMap.get('REQUESTED') ?? 0,
      approved: statusMap.get('APPROVED') ?? 0,
      scheduled: statusMap.get('SCHEDULED') ?? 0,
      collected: statusMap.get('COLLECTED') ?? 0,
      awaitingPayment: statusMap.get('AWAITING_PAYMENT') ?? 0,
      paid: statusMap.get('PAID') ?? 0,
      completed: statusMap.get('COMPLETED') ?? 0,
      cancelled: statusMap.get('CANCELLED') ?? 0,
      rejected: statusMap.get('REJECTED') ?? 0,
    },
    totalSpent: paymentAgg[0]?.totalSpent ?? 0,
    paymentCount: paymentAgg[0]?.count ?? 0,
    recycledKg: collectedAgg[0]?.recyclableKg ?? 0,
    collectedKg: collectedAgg[0]?.collectedKg ?? 0,
    monthlySeries: fillMonthly(months, monthlyRequests, ['requests']),
    recentRequests,
    recentActivities,
  };
}

export async function getOperatorStats(operatorId: string) {
  const months = lastSixMonths();
  const sixMonthsAgo = new Date(`${months[0]}-01T00:00:00.000Z`);

  const [statusAgg, wasteAgg, monthlyRequests, categoryAgg, monthlyWeight, recentRequests] = await Promise.all([
    PickupRequestModel.aggregate<{ _id: string; count: number }>([
      { $match: { assignedOperatorId: operatorId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    PickupRequestModel.aggregate<{ collectedKg: number; recyclableKg: number; nonRecyclableKg: number }>([
      { $match: { assignedOperatorId: operatorId } },
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          collectedKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
          recyclableKg: { $sum: { $ifNull: ['$items.recyclableKg', 0] } },
          nonRecyclableKg: { $sum: { $ifNull: ['$items.nonRecyclableKg', 0] } },
        },
      },
    ]),
    PickupRequestModel.aggregate<{ month: string; requests: number }>([
      { $match: { assignedOperatorId: operatorId, createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, requests: { $sum: 1 } } },
      { $project: { _id: 0, month: '$_id', requests: 1 } },
    ]),
    PickupRequestModel.aggregate<{ name: string; count: number; weightKg: number }>([
      { $match: { assignedOperatorId: operatorId } },
      { $unwind: '$items' },
      { $group: { _id: '$items.categoryName', count: { $sum: 1 }, weightKg: { $sum: { $ifNull: ['$items.actualKg', 0] } } } },
      { $project: { _id: 0, name: '$_id', count: 1, weightKg: 1 } },
      { $sort: { weightKg: -1 } },
      { $limit: 8 },
    ]),
    PickupRequestModel.aggregate<{ month: string; weightKg: number }>([
      { $match: { assignedOperatorId: operatorId, collectedAt: { $gte: sixMonthsAgo } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$collectedAt' } },
          weightKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
        },
      },
      { $project: { _id: 0, month: '$_id', weightKg: 1 } },
    ]),
    PickupRequestModel.find({ assignedOperatorId: operatorId }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
  const monthlySeries = fillMonthly(months, monthlyRequests, ['requests']).map((row, i) => ({
    ...row,
    weightKg: monthlyWeight.find((m) => m.month === months[i])?.weightKg ?? 0,
  }));

  return {
    counts: {
      total: statusAgg.reduce((sum, s) => sum + s.count, 0),
      approved: statusMap.get('APPROVED') ?? 0,
      scheduled: statusMap.get('SCHEDULED') ?? 0,
      collected: statusMap.get('COLLECTED') ?? 0,
      awaitingPayment: statusMap.get('AWAITING_PAYMENT') ?? 0,
      paid: statusMap.get('PAID') ?? 0,
      completed: statusMap.get('COMPLETED') ?? 0,
    },
    statusDistribution: statusAgg.map((s) => ({ status: s._id, count: s.count })),
    categoryDistribution: categoryAgg,
    collectedKg: wasteAgg[0]?.collectedKg ?? 0,
    recyclableKg: wasteAgg[0]?.recyclableKg ?? 0,
    nonRecyclableKg: wasteAgg[0]?.nonRecyclableKg ?? 0,
    monthlySeries,
    recentRequests,
  };
}

/** Real platform impact numbers for the public website (never fabricated). */
export async function getPublicImpact() {
  const [completed, waste, categories, areas] = await Promise.all([
    PickupRequestModel.countDocuments({ status: 'COMPLETED' }),
    PickupRequestModel.aggregate<{ collectedKg: number; recyclableKg: number }>([
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          collectedKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
          recyclableKg: { $sum: { $ifNull: ['$items.recyclableKg', 0] } },
        },
      },
    ]),
    CategoryModel.countDocuments({ active: true }),
    ServiceAreaModel.countDocuments({ active: true }),
  ]);
  return {
    completedPickups: completed,
    collectedKg: waste[0]?.collectedKg ?? 0,
    recycledKg: waste[0]?.recyclableKg ?? 0,
    activeCategories: categories,
    activeAreas: areas,
  };
}
