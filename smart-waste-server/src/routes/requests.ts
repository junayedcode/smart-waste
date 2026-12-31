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
import { objectIdSchema, paginationQuerySchema } from '../validations/common';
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
router.get('/:id', validate(objectIdSchema, 'params'), getRequestById);
router.post('/', requireRole('customer'), validate(createRequestSchema), createRequestHandler);
router.post('/:id/cancel', requireRole('customer', 'admin'), validate(objectIdSchema, 'params'), validate(cancelSchema), cancelRequestHandler);

// Admin workflow actions
router.post('/:id/approve', requireRole('admin'), validate(objectIdSchema, 'params'), validate(approveSchema), approveRequestHandler);
router.post('/:id/reject', requireRole('admin'), validate(objectIdSchema, 'params'), validate(rejectSchema), rejectRequestHandler);
router.post('/:id/reassign', requireRole('admin'), validate(objectIdSchema, 'params'), validate(approveSchema), reassignRequestHandler);

// Operator workflow actions (ownership enforced in service layer)
router.post('/:id/schedule', requireRole('operator'), validate(objectIdSchema, 'params'), validate(scheduleSchema), scheduleRequestHandler);
router.post('/:id/collect', requireRole('operator'), validate(objectIdSchema, 'params'), validate(collectSchema), collectRequestHandler);
router.post('/:id/request-payment', requireRole('operator'), validate(objectIdSchema, 'params'), requestPaymentHandler);
router.put('/:id/recycling', requireRole('operator'), validate(objectIdSchema, 'params'), validate(recyclingSchema), recordRecyclingHandler);
router.post('/:id/complete', requireRole('operator'), validate(objectIdSchema, 'params'), completeProcessingHandler);

export default router;
