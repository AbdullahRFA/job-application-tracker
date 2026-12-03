import { Router } from 'express';
import {
  createRmgJob,
  deleteRmgJob,
  exportRmgJobsCsv,
  getRmgJobById,
  importRmgJobsCsv,
  listRmgJobs,
  updateRmgJob,
} from '../controllers/rmgJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listRmgJobs);
router.post('/', createRmgJob);
router.get('/export', exportRmgJobsCsv);
router.post('/import', importRmgJobsCsv);
router.get('/:id', getRmgJobById);
router.patch('/:id', updateRmgJob);
router.delete('/:id', deleteRmgJob);

export default router;
