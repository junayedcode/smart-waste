import { Router } from 'express';
import { getAuthConfig, getMe, getToken, updateProfile } from '../controllers/authController';
import { requireAuth } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { profileUpdateSchema } from '../validations/operator';

const router = Router();

router.get('/config/auth', getAuthConfig);
router.get('/me', requireAuth, getMe);
router.get('/me/token', requireAuth, getToken);
router.patch('/me/profile', requireAuth, validate(profileUpdateSchema), updateProfile);

export default router;
