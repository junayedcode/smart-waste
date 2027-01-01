import { Router } from 'express';
import {
  createOperatorHandler,
  deleteOperatorHandler,
  getActiveOperators,
  getOperatorById,
  getOperators,
  updateOperatorHandler,
} from '../controllers/operatorController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { operatorCreateSchema, operatorUpdateSchema } from '../validations/operator';
import { objectIdParamsSchema } from '../validations/common';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/', getOperators);
router.get('/active', getActiveOperators);
router.get('/:id', validate(objectIdParamsSchema, 'params'), getOperatorById);
router.post('/', validate(operatorCreateSchema), createOperatorHandler);
router.put('/:id', validate(objectIdParamsSchema, 'params'), validate(operatorUpdateSchema), updateOperatorHandler);
router.delete('/:id', validate(objectIdParamsSchema, 'params'), deleteOperatorHandler);

export default router;
