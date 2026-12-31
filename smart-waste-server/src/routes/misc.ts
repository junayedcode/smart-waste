import { Router } from 'express';
import { getAdminStatsHandler, getDashboardStats } from '../controllers/statsController';
import {
  getNotifications,
  markAllReadHandler,
  markRead,
} from '../controllers/notificationController';
import { uploadHandler } from '../controllers/uploadController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { uploadImage } from '../middlewares/upload';
import { validate } from '../middlewares/validate';
import { objectIdParamsSchema } from '../validations/common';

const router = Router();

router.get('/stats', requireAuth, getDashboardStats);
router.get('/stats/admin', requireAuth, requireRole('admin'), getAdminStatsHandler);

router.get('/notifications', requireAuth, getNotifications);
router.patch('/notifications/read-all', requireAuth, markAllReadHandler);
router.patch('/notifications/:id/read', requireAuth, validate(objectIdParamsSchema, 'params'), markRead);

router.post('/upload', requireAuth, uploadImage.single('file'), uploadHandler);

export default router;
