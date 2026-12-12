import { Router } from 'express';
import {
  getDiscoveredJobById,
  getJobSourcesStatus,
  listDiscoveredJobs,
  syncJobSources,
} from '../controllers/jobDiscoveryController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();
router.use(authenticate, requireVerifiedEmail);

router.get('/', listDiscoveredJobs);
router.get('/sources/status', getJobSourcesStatus);
router.post('/sync', syncJobSources);
router.get('/:id', getDiscoveredJobById);

export default router;
