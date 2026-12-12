import { Router } from 'express';
import { getCandidateProfile, upsertCandidateProfile } from '../controllers/candidateProfileController';
import { authenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();
router.use(authenticate, requireVerifiedEmail);

router.get('/', getCandidateProfile);
router.post('/', upsertCandidateProfile);
router.patch('/', upsertCandidateProfile);

export default router;
