import { Router } from 'express';
import {
  createCategoryHandler,
  deleteCategoryHandler,
  getCategories,
  getCategoryById,
  updateCategoryHandler,
} from '../controllers/categoryController';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { categoryCreateSchema, categoryUpdateSchema } from '../validations/category';
import { objectIdSchema } from '../validations/common';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/', getCategories);
router.get('/:id', validate(objectIdSchema, 'params'), getCategoryById);
router.post('/', validate(categoryCreateSchema), createCategoryHandler);
router.put('/:id', validate(objectIdSchema, 'params'), validate(categoryUpdateSchema), updateCategoryHandler);
router.delete('/:id', validate(objectIdSchema, 'params'), deleteCategoryHandler);

export default router;
