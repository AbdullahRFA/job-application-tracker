import { Router } from 'express';
import {
  createApplicationFromSavedJob,
  deleteSavedJob,
  listSavedJobs,
  saveJob,
} from '../controllers/savedJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();
router.use(authenticate, requireVerifiedEmail);

router.post('/', saveJob);
router.get('/', listSavedJobs);
router.delete('/:id', deleteSavedJob);
router.post('/:id/create-application', createApplicationFromSavedJob);

export default router;
