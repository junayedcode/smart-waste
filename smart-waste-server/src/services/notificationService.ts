import { NotificationModel, type INotification } from '../models/Notification';
import { ApiError } from '../utils/apiError';
import { buildPaginationMeta } from '../utils/apiResponse';

export interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type?: INotification['type'];
  link?: string;
}

export async function createNotification(input: CreateNotificationInput) {
  return NotificationModel.create({
    userId: input.userId,
    title: input.title,
    message: input.message,
    type: input.type ?? 'info',
    link: input.link,
  });
}

export async function notifyUsers(userIds: Array<string | null | undefined>, input: Omit<CreateNotificationInput, 'userId'>) {
  const unique = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  if (!unique.length) return;
  await NotificationModel.insertMany(unique.map((userId) => ({ ...input, userId })));
}

export async function listNotifications(userId: string, query: { page?: number; limit?: number; unreadOnly?: boolean }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const filter = { userId, ...(query.unreadOnly ? { read: false } : {}) };
  const [items, total, unreadCount] = await Promise.all([
    NotificationModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    NotificationModel.countDocuments(filter),
    NotificationModel.countDocuments({ userId, read: false }),
  ]);
  return {
    items,
    unreadCount,
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function markNotificationRead(userId: string, id: string) {
  const notification = await NotificationModel.findOneAndUpdate(
    { _id: id, userId },
    { read: true },
    { new: true }
  ).lean();
  if (!notification) throw ApiError.notFound('Notification not found');
  return notification;
}

export async function markAllRead(userId: string) {
  await NotificationModel.updateMany({ userId, read: false }, { read: true });
  return { updated: true };
}
