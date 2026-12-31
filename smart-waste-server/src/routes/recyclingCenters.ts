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
import { objectIdSchema } from '../validations/common';
import { recyclingCenterCreateSchema, recyclingCenterUpdateSchema } from '../validations/recyclingCenter';

const router = Router();

router.get('/active', requireAuth, requireRole('admin', 'operator'), getActiveRecyclingCenters);
router.use(requireAuth, requireRole('admin'));

router.get('/', getRecyclingCenters);
router.get('/:id', validate(objectIdSchema, 'params'), getRecyclingCenterById);
router.post('/', validate(recyclingCenterCreateSchema), createRecyclingCenterHandler);
router.put('/:id', validate(objectIdSchema, 'params'), validate(recyclingCenterUpdateSchema), updateRecyclingCenterHandler);
router.delete('/:id', validate(objectIdSchema, 'params'), deleteRecyclingCenterHandler);

export default router;
