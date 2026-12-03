import { Router } from 'express';
import {
  createShareLink,
  createSharedApplication,
  createSharedBankJob,
  createSharedCorporateJob,
  createSharedDefenseJob,
  createSharedGovtJob,
  createSharedMediaAviationJob,
  createSharedNgoJob,
  createSharedUniversityJob,
  deleteShareLink,
  deleteSharedApplication,
  deleteSharedBankJob,
  deleteSharedCorporateJob,
  deleteSharedDefenseJob,
  deleteSharedGovtJob,
  deleteSharedMediaAviationJob,
  deleteSharedNgoJob,
  deleteSharedUniversityJob,
  getPublicShare,
  listConnectedViewers,
  listMyShareLinks,
  listSharedWithMe,
  updateShareLink,
  updateSharedApplication,
  updateSharedBankJob,
  updateSharedCorporateJob,
  updateSharedDefenseJob,
  updateSharedGovtJob,
  updateSharedMediaAviationJob,
  updateSharedNgoJob,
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
router.post('/public/:token/bank-jobs', optionalAuthenticate, createSharedBankJob);
router.patch('/public/:token/bank-jobs/:jobId', optionalAuthenticate, updateSharedBankJob);
router.delete('/public/:token/bank-jobs/:jobId', optionalAuthenticate, deleteSharedBankJob);
router.post('/public/:token/ngo-jobs', optionalAuthenticate, createSharedNgoJob);
router.patch('/public/:token/ngo-jobs/:jobId', optionalAuthenticate, updateSharedNgoJob);
router.delete('/public/:token/ngo-jobs/:jobId', optionalAuthenticate, deleteSharedNgoJob);
router.post('/public/:token/corporate-jobs', optionalAuthenticate, createSharedCorporateJob);
router.patch('/public/:token/corporate-jobs/:jobId', optionalAuthenticate, updateSharedCorporateJob);
router.delete('/public/:token/corporate-jobs/:jobId', optionalAuthenticate, deleteSharedCorporateJob);
router.post('/public/:token/defense-jobs', optionalAuthenticate, createSharedDefenseJob);
router.patch('/public/:token/defense-jobs/:jobId', optionalAuthenticate, updateSharedDefenseJob);
router.delete('/public/:token/defense-jobs/:jobId', optionalAuthenticate, deleteSharedDefenseJob);
router.post('/public/:token/media-aviation-jobs', optionalAuthenticate, createSharedMediaAviationJob);
router.patch('/public/:token/media-aviation-jobs/:jobId', optionalAuthenticate, updateSharedMediaAviationJob);
router.delete('/public/:token/media-aviation-jobs/:jobId', optionalAuthenticate, deleteSharedMediaAviationJob);

// Authenticated owner & viewer routes
router.use(authenticate, requireVerifiedEmail);
router.get('/with-me', listSharedWithMe);
router.get('/connections', listConnectedViewers);
router.get('/', listMyShareLinks);
router.post('/', createShareLink);
router.patch('/:id', updateShareLink);
router.delete('/:id', deleteShareLink);

export default router;
