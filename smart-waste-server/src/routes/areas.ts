import { Router } from 'express';
import {
  createAreaHandler,
  deleteAreaHandler,
  getAreaById,
  getAreas,
  updateAreaHandler,
} from '../controllers/areaController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { areaCreateSchema, areaUpdateSchema } from '../validations/area';
import { objectIdSchema } from '../validations/common';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/', getAreas);
router.get('/:id', validate(objectIdSchema, 'params'), getAreaById);
router.post('/', validate(areaCreateSchema), createAreaHandler);
router.put('/:id', validate(objectIdSchema, 'params'), validate(areaUpdateSchema), updateAreaHandler);
router.delete('/:id', validate(objectIdSchema, 'params'), deleteAreaHandler);

export default router;
