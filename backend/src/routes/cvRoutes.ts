import { Router } from 'express';
import multer from 'multer';
import {
  activateCv,
  deleteCv,
  getCvById,
  listCvs,
  reparseCv,
  uploadCv,
} from '../controllers/cvController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();
router.use(authenticate, requireVerifiedEmail);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max (FR-03)
});

router.post('/upload', upload.single('cv'), uploadCv);
router.get('/', listCvs);
router.get('/:id', getCvById);
router.patch('/:id/activate', activateCv);
router.post('/:id/reparse', reparseCv);
router.delete('/:id', deleteCv);

export default router;
