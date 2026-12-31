import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  listNotifications,
  markAllRead,
  markNotificationRead,
} from '../services/notificationService';

export const getNotifications = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  const result = await listNotifications(req.user.id, {
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
    unreadOnly: req.query.unreadOnly === 'true',
  });
  sendSuccess(res, result.items, undefined, 200, { ...result.meta, unreadCount: result.unreadCount });
});

export const markRead = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  sendSuccess(res, await markNotificationRead(req.user.id, req.params.id), 'Notification marked as read');
});

export const markAllReadHandler = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  sendSuccess(res, await markAllRead(req.user.id), 'All notifications marked as read');
});
