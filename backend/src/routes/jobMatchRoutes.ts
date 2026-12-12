import { Router } from 'express';
import {
  calculateJobMatches,
  getJobMatchById,
  getJobSearchAnalytics,
  getSkillGaps,
  listJobMatches,
} from '../controllers/jobMatchController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();
router.use(authenticate, requireVerifiedEmail);

router.post('/calculate', calculateJobMatches);
router.post('/recalculate', calculateJobMatches);
router.get('/skill-gaps', getSkillGaps);
router.get('/analytics', getJobSearchAnalytics);
router.get('/', listJobMatches);
router.get('/:id', getJobMatchById);

export default router;
