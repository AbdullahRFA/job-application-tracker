import { Router } from 'express';
import {
  createMediaAviationJob,
  deleteMediaAviationJob,
  exportMediaAviationJobsCsv,
  getMediaAviationJobById,
  importMediaAviationJobsCsv,
  listMediaAviationJobs,
  updateMediaAviationJob,
} from '../controllers/mediaAviationJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listMediaAviationJobs);
router.post('/', createMediaAviationJob);
router.get('/export', exportMediaAviationJobsCsv);
router.post('/import', importMediaAviationJobsCsv);
router.get('/:id', getMediaAviationJobById);
router.patch('/:id', updateMediaAviationJob);
router.delete('/:id', deleteMediaAviationJob);

export default router;
