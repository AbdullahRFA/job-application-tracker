import { Router } from 'express';
import {
  createApplication,
  deleteApplication,
  exportApplicationsCsv,
  getApplicationById,
  importApplicationsCsv,
  listApplications,
  updateApplication,
} from '../controllers/applicationController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listApplications);
router.post('/', createApplication);
router.get('/export', exportApplicationsCsv);
router.post('/import', importApplicationsCsv);
router.get('/:id', getApplicationById);
router.patch('/:id', updateApplication);
router.delete('/:id', deleteApplication);

export default router;
