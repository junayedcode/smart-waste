import type { HydratedDocument } from 'mongoose';
import { CategoryModel } from '../models/Category';
import {
  PickupRequestModel,
  type IPickupRequest,
  type IRequestItem,
  type IRequestTimelineEntry,
} from '../models/PickupRequest';
import { PaymentModel } from '../models/Payment';
import { RecyclingCenterModel } from '../models/RecyclingCenter';
import { ServiceAreaModel } from '../models/ServiceArea';
import { UserModel } from '../models/User';
import type { AuthUser, Role } from '../types';
import { ApiError } from '../utils/apiError';
import { buildPaginationMeta } from '../utils/apiResponse';
import {
  CANCELLABLE_STATUSES,
  assertTransition,
  calculateFee,
  escapeRegex,
  generateRequestNumber,
  isSlotEnded,
  recyclingWeightsMatch,
  roundMoney,
  roundWeight,
  scheduledPickupAtForSlot,
} from '../utils/domain';
import { createNotification, notifyUsers } from './notificationService';

const WEIGHT_TOLERANCE = 0.001;
const ALLOWED_SORTS = new Set([
  'createdAt', '-createdAt', 'estimatedFee', '-estimatedFee',
  'preferredDate', '-preferredDate', 'status', '-status',
]);

export interface RequestQuery {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  status?: string;
  paymentStatus?: string;
  categoryId?: string;
  areaId?: string;
  operatorId?: string;
  customerId?: string;
  from?: string;
  to?: string;
}

function timelineEntry(
  status: IRequestTimelineEntry['status'],
  note: string,
  actor: AuthUser,
  at = new Date()
): IRequestTimelineEntry {
  return { status, note, actorId: actor.id, actorRole: actor.role, at };
}

function ownershipFilter(user: AuthUser): Record<string, unknown> {
  if (user.role === 'customer') return { customerId: user.id };
  if (user.role === 'operator') return { assignedOperatorId: user.id };
  return {};
}

function buildFilter(user: AuthUser, query: RequestQuery): Record<string, unknown> {
  const filter: Record<string, unknown> = { ...ownershipFilter(user) };
  if (query.status) filter.status = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.categoryId) filter['items.categoryId'] = query.categoryId;
  if (query.areaId) filter.areaId = query.areaId;
  if (user.role === 'admin') {
    if (query.operatorId) filter.assignedOperatorId = query.operatorId;
    if (query.customerId) filter.customerId = query.customerId;
  }
  if (query.search) {
    const regex = { $regex: query.search, $options: 'i' };
    filter.$or = [
      { requestNumber: regex },
      { customerName: regex },
      { customerEmail: regex },
      { 'areaSnapshot.name': regex },
    ];
  }
  if (query.from || query.to) {
    const createdAt: Record<string, Date> = {};
    if (query.from) createdAt.$gte = new Date(query.from);
    if (query.to) createdAt.$lte = new Date(query.to);
    filter.createdAt = createdAt;
  }
  return filter;
}

async function findOwnedRequest(user: AuthUser, id: string): Promise<HydratedDocument<IPickupRequest>> {
  const request = await PickupRequestModel.findOne({ _id: id, ...ownershipFilter(user) });
  if (!request) throw ApiError.notFound('Pickup request not found');
  return request;
}

async function notifyAdmins(input: { title: string; message: string; type?: 'info' | 'success' | 'warning'; link?: string }) {
  const admins = await UserModel.find({ role: 'admin', isActive: true }).select('_id').lean();
  await notifyUsers(admins.map((a) => String(a._id)), input);
}

export async function listRequests(user: AuthUser, query: RequestQuery) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const sort = query.sort && ALLOWED_SORTS.has(query.sort) ? query.sort : '-createdAt';
  const filter = buildFilter(user, query);

  const [items, total] = await Promise.all([
    PickupRequestModel.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    PickupRequestModel.countDocuments(filter),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getRequest(user: AuthUser, id: string) {
  return findOwnedRequest(user, id);
}

export async function createRequest(
  user: AuthUser,
  input: {
    areaId: string;
    items: Array<{ categoryId: string; estimatedKg: number; description?: string; imageUrl?: string }>;
    address: { street: string; landmark?: string; city: string };
    preferredDate: Date;
    preferredTimeSlot: string;
    instructions?: string;
    wasteImageUrl?: string;
  }
) {
  const area = await ServiceAreaModel.findById(input.areaId).lean();
  if (!area || !area.active) throw ApiError.badRequest('Selected service area is inactive or does not exist');

  const categoryIds = input.items.map((i) => i.categoryId);
  const categories = await CategoryModel.find({ _id: { $in: categoryIds }, active: true }).lean();
  if (categories.length !== categoryIds.length) {
    throw ApiError.badRequest('One or more selected waste categories are inactive or do not exist');
  }
  const categoryMap = new Map(categories.map((c) => [String(c._id), c]));

  const preferredDate = new Date(input.preferredDate);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  if (preferredDate < startOfToday) throw ApiError.badRequest('Preferred pickup date cannot be in the past');

  const items: IRequestItem[] = input.items.map((item) => {
    const category = categoryMap.get(item.categoryId)!;
    return {
      categoryId: category._id,
      categoryName: category.name,
      categorySlug: category.slug,
      pricePerKg: category.pricePerKg,
      estimatedKg: roundWeight(item.estimatedKg),
      description: item.description?.trim() || undefined,
      imageUrl: item.imageUrl || undefined,
      actualKg: null,
      recyclableKg: null,
      nonRecyclableKg: null,
      processed: false,
    };
  });

  const estimatedFee = calculateFee(items, 'estimated');
  let created: IPickupRequest | null = null;
  for (let attempt = 0; attempt < 5 && !created; attempt++) {
    try {
      created = await PickupRequestModel.create({
        requestNumber: generateRequestNumber(),
        customerId: user.id,
        customerName: user.name,
        customerEmail: user.email,
        areaId: area._id,
        areaSnapshot: { name: area.name, city: area.city },
        address: input.address,
        items,
        preferredDate,
        preferredTimeSlot: input.preferredTimeSlot,
        instructions: input.instructions,
        wasteImageUrl: input.wasteImageUrl || undefined,
        estimatedFee,
        status: 'REQUESTED',
        paymentStatus: 'UNPAID',
        timeline: [timelineEntry('REQUESTED', 'Pickup request submitted by customer', user)],
      });
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  if (!created) throw ApiError.conflict('Could not generate a unique request number, please retry');

  await notifyAdmins({
    title: 'New pickup request',
    message: `${created.requestNumber} from ${user.name} needs approval and operator assignment.`,
    type: 'info',
    link: '/admin/requests',
  });

  return created;
}

export async function cancelRequest(user: AuthUser, id: string, reason?: string) {
  if (user.role !== 'customer' && user.role !== 'admin') {
    throw ApiError.forbidden('Only the customer or an admin can cancel a request');
  }
  const request = await findOwnedRequest(user, id);
  assertTransition(request.status, CANCELLABLE_STATUSES, 'cancel');
  if (request.paymentStatus === 'PAID') {
    throw ApiError.conflict('Cannot cancel a request that has already been paid for');
  }

  request.status = 'CANCELLED';
  request.cancellationReason = reason;
  request.cancelledAt = new Date();
  request.timeline.push(timelineEntry('CANCELLED', reason ? `Cancelled: ${reason}` : 'Cancelled before collection started', user));
  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Pickup request cancelled',
    message: `${request.requestNumber} has been cancelled.`,
    type: 'warning',
    link: `/dashboard/requests/${request._id}`,
  });
  if (request.assignedOperatorId) {
    await createNotification({
      userId: request.assignedOperatorId,
      title: 'Assigned request cancelled',
      message: `${request.requestNumber} was cancelled before collection.`,
      type: 'warning',
      link: '/operator/requests',
    });
  }
  return request;
}

async function resolveActiveOperator(operatorId: string) {
  const operator = await UserModel.findOne({ _id: operatorId, role: 'operator' }).lean();
  if (!operator) throw ApiError.badRequest('Selected operator does not exist');
  if (!operator.isActive) throw ApiError.badRequest('Selected operator is inactive');
  return operator;
}

export async function approveAndAssign(admin: AuthUser, id: string, operatorId: string) {
  const request = await findOwnedRequest(admin, id);
  assertTransition(request.status, ['REQUESTED'], 'approve');
  const operator = await resolveActiveOperator(operatorId);

  request.status = 'APPROVED';
  request.assignedOperatorId = String(operator._id);
  request.assignedOperatorName = operator.name;
  request.rejectionReason = undefined;
  request.timeline.push(timelineEntry('APPROVED', `Approved and assigned to ${operator.name}`, admin));
  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Pickup request approved',
    message: `${request.requestNumber} has been approved and assigned to ${operator.name}.`,
    type: 'success',
    link: '/dashboard/requests',
  });
  await createNotification({
    userId: String(operator._id),
    title: 'New pickup assignment',
    message: `You have been assigned to ${request.requestNumber}. Please confirm the pickup schedule.`,
    type: 'success',
    link: '/operator/requests',
  });
  return request;
}

export async function rejectRequest(admin: AuthUser, id: string, reason: string) {
  const request = await findOwnedRequest(admin, id);
  assertTransition(request.status, ['REQUESTED'], 'reject');

  request.status = 'REJECTED';
  request.rejectionReason = reason;
  request.timeline.push(timelineEntry('REJECTED', `Rejected: ${reason}`, admin));
  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Pickup request rejected',
    message: `${request.requestNumber} was rejected. Reason: ${reason}`,
    type: 'error',
    link: '/dashboard/requests',
  });
  return request;
}

export async function reassignRequest(admin: AuthUser, id: string, operatorId: string) {
  const request = await findOwnedRequest(admin, id);
  assertTransition(request.status, CANCELLABLE_STATUSES, 'reassign');
  const operator = await resolveActiveOperator(operatorId);
  const previousOperatorId = request.assignedOperatorId;
  const previousOperatorName = request.assignedOperatorName;

  request.status = 'APPROVED';
  request.assignedOperatorId = String(operator._id);
  request.assignedOperatorName = operator.name;
  request.scheduledPickupAt = null;
  request.scheduledTimeSlot = null;
  request.scheduleNotes = undefined;
  request.timeline.push(
    timelineEntry(
      'APPROVED',
      `Reassigned from ${previousOperatorName ?? 'unassigned'} to ${operator.name} before collection`,
      admin
    )
  );
  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Pickup operator reassigned',
    message: `${request.requestNumber} is now assigned to ${operator.name}.`,
    type: 'info',
    link: '/dashboard/requests',
  });
  await createNotification({
    userId: String(operator._id),
    title: 'New pickup assignment',
    message: `You have been assigned to ${request.requestNumber}. Please confirm the pickup schedule.`,
    type: 'success',
    link: '/operator/requests',
  });
  if (previousOperatorId && previousOperatorId !== String(operator._id)) {
    await createNotification({
      userId: previousOperatorId,
      title: 'Assignment removed',
      message: `${request.requestNumber} was reassigned to ${operator.name}.`,
      type: 'warning',
      link: '/operator/requests',
    });
  }
  return request;
}

export async function schedulePickup(
  operator: AuthUser,
  id: string,
  input: { scheduledDate: Date; timeSlot: 'Morning (8AM - 12PM)' | 'Afternoon (12PM - 4PM)' | 'Evening (4PM - 7PM)'; notes?: string }
) {
  const request = await findOwnedRequest(operator, id);
  assertTransition(request.status, ['APPROVED'], 'schedule');
  const scheduledDate = new Date(input.scheduledDate);
  if (Number.isNaN(scheduledDate.getTime())) throw ApiError.badRequest('Invalid schedule date');
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const schedDay = new Date(Date.UTC(scheduledDate.getUTCFullYear(), scheduledDate.getUTCMonth(), scheduledDate.getUTCDate()));
  if (schedDay < startOfToday) throw ApiError.badRequest('Scheduled date cannot be in the past');
  if (isSlotEnded(scheduledDate, input.timeSlot)) {
    throw ApiError.badRequest('Selected time slot has already ended for that date');
  }
  const scheduledPickupAt = scheduledPickupAtForSlot(scheduledDate, input.timeSlot);

  request.status = 'SCHEDULED';
  request.scheduledPickupAt = scheduledPickupAt;
  request.scheduledTimeSlot = input.timeSlot;
  request.scheduleNotes = input.notes;
  request.timeline.push(timelineEntry('SCHEDULED', `Pickup scheduled for ${input.timeSlot} (${scheduledPickupAt.toISOString()})`, operator));
  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Pickup scheduled',
    message: `${request.requestNumber} is scheduled for ${input.timeSlot}.`,
    type: 'success',
    link: '/dashboard/requests',
  });
  return request;
}

export async function collectRequest(
  operator: AuthUser,
  id: string,
  input: {
    items: Array<{ itemId: string; actualKg: number }>;
    proofImageUrl?: string;
    notes?: string;
  }
) {
  const request = await findOwnedRequest(operator, id);
  assertTransition(request.status, ['SCHEDULED'], 'record collection');

  const byId = new Map(input.items.map((i) => [i.itemId, i.actualKg]));
  if (byId.size !== input.items.length) throw ApiError.badRequest('Duplicate item entries are not allowed');
  if (byId.size !== request.items.length) {
    throw ApiError.badRequest('Actual weight must be provided for every waste category in this request');
  }

  let totalActual = 0;
  for (const item of request.items) {
    const actual = byId.get(String(item._id));
    if (actual === undefined) {
      throw ApiError.badRequest(`Missing actual weight for ${item.categoryName}`);
    }
    item.actualKg = roundWeight(actual);
    totalActual += item.actualKg;
  }
  if (totalActual <= 0) throw ApiError.badRequest('Total collected weight must be greater than zero');

  // Final fee is ALWAYS calculated server-side from the saved category price snapshot.
  const finalFee = calculateFee(request.items, 'actual');
  request.finalFee = finalFee;
  request.proofImageUrl = input.proofImageUrl || undefined;
  request.collectionNotes = input.notes?.trim() || undefined;
  request.collectedAt = new Date();
  request.status = 'COLLECTED';
  request.timeline.push(
    timelineEntry('COLLECTED', `Collected ${roundWeight(totalActual)} kg. Final fee calculated: ৳${finalFee}`, operator)
  );
  await request.save();

  await notifyUsers([request.customerId], {
    title: 'Waste collected',
    message: `${request.requestNumber} was collected. Final payable amount: ৳${finalFee}.`,
    type: 'success',
    link: '/dashboard/payments',
  });
  await notifyAdmins({
    title: 'Collection recorded',
    message: `${request.requestNumber} collected by ${operator.name} (৳${finalFee}).`,
    type: 'info',
    link: '/admin/requests',
  });
  return request;
}

export async function requestPayment(operator: AuthUser, id: string) {
  const request = await findOwnedRequest(operator, id);
  assertTransition(request.status, ['COLLECTED'], 'request payment');
  if (!request.finalFee || request.finalFee <= 0) {
    throw ApiError.conflict('Cannot request payment for a zero-value collection');
  }

  request.status = 'AWAITING_PAYMENT';
  request.paymentStatus = 'UNPAID';
  request.timeline.push(timelineEntry('AWAITING_PAYMENT', `Payment requested: ৳${request.finalFee}`, operator));
  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Payment awaited',
    message: `Please complete payment of ৳${request.finalFee} for ${request.requestNumber}.`,
    type: 'warning',
    link: '/dashboard/payments',
  });
  return request;
}

export async function recordRecycling(
  operator: AuthUser,
  id: string,
  input: {
    items: Array<{
      itemId: string;
      recyclableKg: number;
      nonRecyclableKg: number;
      recyclingCenterId?: string;
      processed: boolean;
    }>;
    notes: string;
  }
) {
  const request = await findOwnedRequest(operator, id);
  assertTransition(request.status, ['PAID'], 'record recycling information');
  if (!input.notes?.trim()) throw ApiError.badRequest('Recycling notes are required');

  const byId = new Map(input.items.map((i) => [i.itemId, i]));
  if (byId.size !== input.items.length || byId.size !== request.items.length) {
    throw ApiError.badRequest('Recycling information must be provided once for every category');
  }

  const centerIds = [...new Set(input.items.map((item) => item.recyclingCenterId).filter((id): id is string => Boolean(id)))];
  const centers = centerIds.length
    ? await RecyclingCenterModel.find({ _id: { $in: centerIds }, active: true }).lean()
    : [];
  const centerMap = new Map(centers.map((center) => [String(center._id), center]));
  if (centerMap.size !== centerIds.length) {
    throw ApiError.badRequest('A selected recycling center is inactive or does not exist');
  }

  let totalCollected = 0;
  let totalAccounted = 0;
  for (const item of request.items) {
    const entry = byId.get(String(item._id));
    if (!entry) throw ApiError.badRequest(`Missing recycling details for ${item.categoryName}`);
    const actual = item.actualKg ?? 0;
    const recyclable = roundWeight(entry.recyclableKg);
    const nonRecyclable = roundWeight(entry.nonRecyclableKg);
    const accounted = roundWeight(recyclable + nonRecyclable);
    if (!recyclingWeightsMatch(actual, recyclable, nonRecyclable)) {
      throw ApiError.unprocessable(
        `For ${item.categoryName}, recyclable (${recyclable} kg) + non-recyclable (${nonRecyclable} kg) must equal actual collected weight (${actual} kg)`
      );
    }
    item.recyclableKg = recyclable;
    item.nonRecyclableKg = nonRecyclable;
    item.processed = entry.processed;
    item.processingStatus = entry.processed ? 'PROCESSED' : 'PENDING';
    const center = entry.recyclingCenterId ? centerMap.get(entry.recyclingCenterId) : undefined;
    item.recyclingCenterId = center?._id ?? null;
    item.recyclingCenterName = center?.name ?? null;
    totalCollected += actual;
    totalAccounted += accounted;
  }
  if (Math.abs(totalAccounted - totalCollected) > WEIGHT_TOLERANCE) {
    throw ApiError.unprocessable('Total recyclable + non-recyclable weight must equal total collected weight');
  }

  request.recyclingNotes = input.notes.trim();
  request.timeline.push(timelineEntry('PAID', 'Recycling details recorded by operator', operator));
  await request.save();
  return request;
}

export async function completeProcessing(operator: AuthUser, id: string) {
  const request = await findOwnedRequest(operator, id);
  assertTransition(request.status, ['PAID'], 'complete processing');

  const paid = await PaymentModel.findOne({ requestId: request._id, status: 'PAID' }).lean();
  if (!paid) throw ApiError.conflict('Payment must be verified before completing processing');

  for (const item of request.items) {
    const actual = item.actualKg ?? 0;
    const recyclable = item.recyclableKg ?? 0;
    const nonRecyclable = item.nonRecyclableKg ?? 0;
    if (!item.processed) {
      throw ApiError.conflict(`Category "${item.categoryName}" has not been processed yet`);
    }
    if (!recyclingWeightsMatch(actual, recyclable, nonRecyclable)) {
      throw ApiError.conflict(`Recycling weight mismatch for "${item.categoryName}"`);
    }
  }

  request.status = 'COMPLETED';
  request.completedAt = new Date();
  request.timeline.push(timelineEntry('COMPLETED', 'All categories processed and recycling completed', operator));
  await request.save();

  await createNotification({
    userId: request.customerId,
    title: 'Recycling completed',
    message: `${request.requestNumber} has been fully processed. Thank you for recycling with us!`,
    type: 'success',
    link: `/dashboard/requests/${request._id}`,
  });
  await notifyAdmins({
    title: 'Request completed',
    message: `${request.requestNumber} completed by ${operator.name}.`,
    type: 'success',
    link: '/admin/requests',
  });
  return request;
}

export function estimateFee(items: Array<{ pricePerKg: number; estimatedKg: number }>): number {
  return roundMoney(items.reduce((sum, i) => sum + i.pricePerKg * i.estimatedKg, 0));
}

export async function getRequestForPayment(id: string, customerId?: string) {
  return PickupRequestModel.findOne({
    _id: id,
    ...(customerId ? { customerId } : {}),
  });
}

export async function getAdminRequestOverview() {
  const [statusCounts, total] = await Promise.all([
    PickupRequestModel.aggregate<{ _id: string; count: number }>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    PickupRequestModel.countDocuments(),
  ]);
  return { total, byStatus: statusCounts };
}

