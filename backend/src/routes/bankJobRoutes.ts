import { Router } from 'express';
import {
  createBankJob,
  deleteBankJob,
  exportBankJobsCsv,
  getBankJobById,
  importBankJobsCsv,
  listBankJobs,
  updateBankJob,
} from '../controllers/bankJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listBankJobs);
router.post('/', createBankJob);
router.get('/export', exportBankJobsCsv);
router.post('/import', importBankJobsCsv);
router.get('/:id', getBankJobById);
router.patch('/:id', updateBankJob);
router.delete('/:id', deleteBankJob);

export default router;
