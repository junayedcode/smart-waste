import { Router } from 'express';
import {
  createRecyclingCenterHandler,
  deleteRecyclingCenterHandler,
  getActiveRecyclingCenters,
  getRecyclingCenterById,
  getRecyclingCenters,
  updateRecyclingCenterHandler,
} from '../controllers/recyclingCenterController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { objectIdParamsSchema } from '../validations/common';
import { recyclingCenterCreateSchema, recyclingCenterUpdateSchema } from '../validations/recyclingCenter';

const router = Router();

router.get('/active', requireAuth, requireRole('admin', 'operator'), getActiveRecyclingCenters);
router.use(requireAuth, requireRole('admin'));

router.get('/', getRecyclingCenters);
router.get('/:id', validate(objectIdParamsSchema, 'params'), getRecyclingCenterById);
router.post('/', validate(recyclingCenterCreateSchema), createRecyclingCenterHandler);
router.put('/:id', validate(objectIdParamsSchema, 'params'), validate(recyclingCenterUpdateSchema), updateRecyclingCenterHandler);
router.delete('/:id', validate(objectIdParamsSchema, 'params'), deleteRecyclingCenterHandler);

export default router;
