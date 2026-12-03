import { Router } from 'express';
import {
  createHealthcareJob,
  deleteHealthcareJob,
  exportHealthcareJobsCsv,
  getHealthcareJobById,
  importHealthcareJobsCsv,
  listHealthcareJobs,
  updateHealthcareJob,
} from '../controllers/healthcareJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listHealthcareJobs);
router.post('/', createHealthcareJob);
router.get('/export', exportHealthcareJobsCsv);
router.post('/import', importHealthcareJobsCsv);
router.get('/:id', getHealthcareJobById);
router.patch('/:id', updateHealthcareJob);
router.delete('/:id', deleteHealthcareJob);

export default router;
