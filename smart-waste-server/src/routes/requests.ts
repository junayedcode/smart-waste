import { Router } from 'express';
import {
  approveRequestHandler,
  cancelRequestHandler,
  collectRequestHandler,
  completeProcessingHandler,
  createRequestHandler,
  getRequestById,
  getRequests,
  recordRecyclingHandler,
  reassignRequestHandler,
  rejectRequestHandler,
  requestPaymentHandler,
  scheduleRequestHandler,
} from '../controllers/requestController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { objectIdParamsSchema, paginationQuerySchema } from '../validations/common';
import {
  approveSchema,
  cancelSchema,
  collectSchema,
  createRequestSchema,
  recyclingSchema,
  rejectSchema,
  scheduleSchema,
} from '../validations/request';

const router = Router();
router.use(requireAuth);

router.get('/', validate(paginationQuerySchema, 'query'), getRequests);
router.get('/:id', validate(objectIdParamsSchema, 'params'), getRequestById);
router.post('/', requireRole('customer'), validate(createRequestSchema), createRequestHandler);
router.post('/:id/cancel', requireRole('customer', 'admin'), validate(objectIdParamsSchema, 'params'), validate(cancelSchema), cancelRequestHandler);

// Admin workflow actions
router.post('/:id/approve', requireRole('admin'), validate(objectIdParamsSchema, 'params'), validate(approveSchema), approveRequestHandler);
router.patch('/:id/approve', requireRole('admin'), validate(objectIdParamsSchema, 'params'), validate(approveSchema), approveRequestHandler);
router.post('/:id/reject', requireRole('admin'), validate(objectIdParamsSchema, 'params'), validate(rejectSchema), rejectRequestHandler);
router.patch('/:id/reject', requireRole('admin'), validate(objectIdParamsSchema, 'params'), validate(rejectSchema), rejectRequestHandler);
router.post('/:id/reassign', requireRole('admin'), validate(objectIdParamsSchema, 'params'), validate(approveSchema), reassignRequestHandler);

// Operator workflow actions (ownership enforced in service layer)
router.post('/:id/schedule', requireRole('operator'), validate(objectIdParamsSchema, 'params'), validate(scheduleSchema), scheduleRequestHandler);
router.post('/:id/collect', requireRole('operator'), validate(objectIdParamsSchema, 'params'), validate(collectSchema), collectRequestHandler);
router.post('/:id/request-payment', requireRole('operator'), validate(objectIdParamsSchema, 'params'), requestPaymentHandler);
router.put('/:id/recycling', requireRole('operator'), validate(objectIdParamsSchema, 'params'), validate(recyclingSchema), recordRecyclingHandler);
router.post('/:id/complete', requireRole('operator'), validate(objectIdParamsSchema, 'params'), completeProcessingHandler);

export default router;
