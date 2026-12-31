import { Router } from 'express';
import { publicAreas, publicCategories, publicImpact, publicServices } from '../controllers/publicController';
import { chatHandler } from '../controllers/aiController';
import { rateLimit } from 'express-rate-limit';

const router = Router();
const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

router.get('/categories', publicCategories);
router.get('/areas', publicAreas);
router.get('/services', publicServices);
router.get('/impact', publicImpact);
router.post('/ai/chat', aiLimiter, chatHandler);

export default router;
