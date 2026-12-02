import { Router } from 'express';
import {
  createGovtJob,
  deleteGovtJob,
  exportGovtJobsCsv,
  getGovtJobById,
  getGovtJobSummary,
  listGovtJobs,
  updateGovtJob,
} from '../controllers/govtJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listGovtJobs);
router.post('/', createGovtJob);
router.get('/summary', getGovtJobSummary);
router.get('/export', exportGovtJobsCsv);
router.get('/:id', getGovtJobById);
router.patch('/:id', updateGovtJob);
router.delete('/:id', deleteGovtJob);

export default router;
