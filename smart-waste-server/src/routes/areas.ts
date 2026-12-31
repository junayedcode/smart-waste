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
import { objectIdParamsSchema } from '../validations/common';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/', getAreas);
router.get('/:id', validate(objectIdParamsSchema, 'params'), getAreaById);
router.post('/', validate(areaCreateSchema), createAreaHandler);
router.put('/:id', validate(objectIdParamsSchema, 'params'), validate(areaUpdateSchema), updateAreaHandler);
router.delete('/:id', validate(objectIdParamsSchema, 'params'), deleteAreaHandler);

export default router;
