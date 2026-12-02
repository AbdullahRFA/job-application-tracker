import { Router } from 'express';
import {
  createUniversityJob,
  deleteUniversityJob,
  exportUniversityJobsCsv,
  getUniversityJobById,
  importUniversityJobsCsv,
  listUniversityJobs,
  updateUniversityJob,
} from '../controllers/universityJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listUniversityJobs);
router.post('/', createUniversityJob);
router.get('/export', exportUniversityJobsCsv);
router.post('/import', importUniversityJobsCsv);
router.get('/:id', getUniversityJobById);
router.patch('/:id', updateUniversityJob);
router.delete('/:id', deleteUniversityJob);

export default router;
