import { Router } from 'express';
import {
  createResearchApp,
  deleteResearchApp,
  exportResearchAppsCsv,
  getResearchAppById,
  importResearchAppsCsv,
  listResearchApps,
  updateResearchApp,
} from '../controllers/researchAppController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail);

router.get('/', listResearchApps);
router.post('/', createResearchApp);
router.get('/export', exportResearchAppsCsv);
router.post('/import', importResearchAppsCsv);
router.get('/:id', getResearchAppById);
router.patch('/:id', updateResearchApp);
router.delete('/:id', deleteResearchApp);

export default router;
