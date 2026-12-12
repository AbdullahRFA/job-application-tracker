import { Router } from 'express';
import {
  analyzeCircular,
  confirmCircularDeadline,
  getCircularAnalysisById,
  listCircularAnalyses,
} from '../controllers/circularAnalysisController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();
router.use(authenticate, requireVerifiedEmail);

router.post('/', analyzeCircular);
router.get('/', listCircularAnalyses);
router.get('/:id', getCircularAnalysisById);
router.patch('/:id/deadline', confirmCircularDeadline);

export default router;
