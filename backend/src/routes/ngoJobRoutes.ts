import { Router } from 'express';
import {
  createNgoJob,
  deleteNgoJob,
  exportNgoJobsCsv,
  getNgoJobById,
  importNgoJobsCsv,
  listNgoJobs,
  updateNgoJob,
} from '../controllers/ngoJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listNgoJobs);
router.post('/', createNgoJob);
router.get('/export', exportNgoJobsCsv);
router.post('/import', importNgoJobsCsv);
router.get('/:id', getNgoJobById);
router.patch('/:id', updateNgoJob);
router.delete('/:id', deleteNgoJob);

export default router;
