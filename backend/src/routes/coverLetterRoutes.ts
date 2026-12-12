import { Router } from 'express';
import {
  deleteCoverLetter,
  exportCoverLetter,
  generateCoverLetter,
  getCoverLetterById,
  listCoverLetters,
  updateCoverLetter,
} from '../controllers/coverLetterController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();
router.use(authenticate, requireVerifiedEmail);

router.post('/generate', generateCoverLetter);
router.get('/', listCoverLetters);
router.get('/:id/export', exportCoverLetter);
router.get('/:id', getCoverLetterById);
router.patch('/:id', updateCoverLetter);
router.delete('/:id', deleteCoverLetter);

export default router;
