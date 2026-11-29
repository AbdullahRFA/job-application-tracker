import { Router } from 'express';
import { getDashboardSummary } from '../controllers/dashboardController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/summary', getDashboardSummary);

export default router;
