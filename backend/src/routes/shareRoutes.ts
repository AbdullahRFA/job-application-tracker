import { Router } from 'express';
import {
  createShareLink,
  createSharedApplication,
  createSharedGovtJob,
  createSharedUniversityJob,
  deleteShareLink,
  deleteSharedApplication,
  deleteSharedGovtJob,
  deleteSharedUniversityJob,
  getPublicShare,
  listConnectedViewers,
  listMyShareLinks,
  listSharedWithMe,
  updateShareLink,
  updateSharedApplication,
  updateSharedGovtJob,
  updateSharedUniversityJob,
} from '../controllers/shareController';
import { authenticate, optionalAuthenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

// Public / shared link routes (optional auth auto-connects logged-in viewers)
router.get('/public/:token', optionalAuthenticate, getPublicShare);
router.post('/public/:token/applications', optionalAuthenticate, createSharedApplication);
router.patch('/public/:token/applications/:appId', optionalAuthenticate, updateSharedApplication);
router.delete('/public/:token/applications/:appId', optionalAuthenticate, deleteSharedApplication);
router.post('/public/:token/govt-jobs', optionalAuthenticate, createSharedGovtJob);
router.patch('/public/:token/govt-jobs/:jobId', optionalAuthenticate, updateSharedGovtJob);
router.delete('/public/:token/govt-jobs/:jobId', optionalAuthenticate, deleteSharedGovtJob);
router.post('/public/:token/university-jobs', optionalAuthenticate, createSharedUniversityJob);
router.patch('/public/:token/university-jobs/:jobId', optionalAuthenticate, updateSharedUniversityJob);
router.delete('/public/:token/university-jobs/:jobId', optionalAuthenticate, deleteSharedUniversityJob);

// Authenticated owner & viewer routes
router.use(authenticate, requireVerifiedEmail);
router.get('/with-me', listSharedWithMe);
router.get('/connections', listConnectedViewers);
router.get('/', listMyShareLinks);
router.post('/', createShareLink);
router.patch('/:id', updateShareLink);
router.delete('/:id', deleteShareLink);

export default router;
