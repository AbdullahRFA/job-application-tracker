import { Router } from 'express';
import {
  createAutonomousJob,
  deleteAutonomousJob,
  exportAutonomousJobsCsv,
  getAutonomousJobById,
  importAutonomousJobsCsv,
  listAutonomousJobs,
  updateAutonomousJob,
} from '../controllers/autonomousJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listAutonomousJobs);
router.post('/', createAutonomousJob);
router.get('/export', exportAutonomousJobsCsv);
router.post('/import', importAutonomousJobsCsv);
router.get('/:id', getAutonomousJobById);
router.patch('/:id', updateAutonomousJob);
router.delete('/:id', deleteAutonomousJob);

export default router;
