import { Router } from 'express';
import { z } from 'zod';
import {
  getPaymentByIdHandler,
  getPayments,
  initiatePaymentHandler,
  paymentFailedHandler,
  paymentIpnHandler,
  verifyPaymentHandler,
} from '../controllers/paymentController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { objectIdParamsSchema, objectIdSchema } from '../validations/common';

const router = Router();

router.post('/ipn', paymentIpnHandler);

router.use(requireAuth);
router.get('/', getPayments);
router.get('/:id', validate(objectIdParamsSchema, 'params'), getPaymentByIdHandler);
router.post('/initiate', requireRole('customer'), validate(z.object({ requestId: objectIdSchema })), initiatePaymentHandler);
router.post('/verify', requireRole('customer'), verifyPaymentHandler);
router.post('/failed', requireRole('customer'), paymentFailedHandler);

export default router;
