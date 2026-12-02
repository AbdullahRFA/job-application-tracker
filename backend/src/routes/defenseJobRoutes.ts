import { Router } from 'express';
import {
  createDefenseJob,
  deleteDefenseJob,
  exportDefenseJobsCsv,
  getDefenseJobById,
  importDefenseJobsCsv,
  listDefenseJobs,
  updateDefenseJob,
} from '../controllers/defenseJobController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listDefenseJobs);
router.post('/', createDefenseJob);
router.get('/export', exportDefenseJobsCsv);
router.post('/import', importDefenseJobsCsv);
router.get('/:id', getDefenseJobById);
router.patch('/:id', updateDefenseJob);
router.delete('/:id', deleteDefenseJob);

export default router;
