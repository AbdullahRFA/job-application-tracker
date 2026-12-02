import { Router } from 'express';
import {
  createCorporateJob,
  deleteCorporateJob,
  exportCorporateJobsCsv,
  getCorporateJobById,
  importCorporateJobsCsv,
  listCorporateJobs,
  updateCorporateJob,
} from '../controllers/corporateJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listCorporateJobs);
router.post('/', createCorporateJob);
router.get('/export', exportCorporateJobsCsv);
router.post('/import', importCorporateJobsCsv);
router.get('/:id', getCorporateJobById);
router.patch('/:id', updateCorporateJob);
router.delete('/:id', deleteCorporateJob);

export default router;
