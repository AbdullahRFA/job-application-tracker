import { Router } from 'express';
import {
  createShareLink,
  createSharedApplication,
  createSharedAutonomousJob,
  createSharedBankJob,
  createSharedCorporateJob,
  createSharedDefenseJob,
  createSharedGovtJob,
  createSharedHealthcareJob,
  createSharedMediaAviationJob,
  createSharedNgoJob,
  createSharedResearchApp,
  createSharedRmgJob,
  createSharedUniversityJob,
  deleteShareLink,
  deleteSharedApplication,
  deleteSharedAutonomousJob,
  deleteSharedBankJob,
  deleteSharedCorporateJob,
  deleteSharedDefenseJob,
  deleteSharedGovtJob,
  deleteSharedHealthcareJob,
  deleteSharedMediaAviationJob,
  deleteSharedNgoJob,
  deleteSharedResearchApp,
  deleteSharedRmgJob,
  deleteSharedUniversityJob,
  getPublicShare,
  listConnectedViewers,
  listMyShareLinks,
  listSharedWithMe,
  updateShareLink,
  updateSharedApplication,
  updateSharedAutonomousJob,
  updateSharedBankJob,
  updateSharedCorporateJob,
  updateSharedDefenseJob,
  updateSharedGovtJob,
  updateSharedHealthcareJob,
  updateSharedMediaAviationJob,
  updateSharedNgoJob,
  updateSharedResearchApp,
  updateSharedRmgJob,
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
router.post('/public/:token/healthcare-jobs', optionalAuthenticate, createSharedHealthcareJob);
router.patch('/public/:token/healthcare-jobs/:jobId', optionalAuthenticate, updateSharedHealthcareJob);
router.delete('/public/:token/healthcare-jobs/:jobId', optionalAuthenticate, deleteSharedHealthcareJob);
router.post('/public/:token/rmg-jobs', optionalAuthenticate, createSharedRmgJob);
router.patch('/public/:token/rmg-jobs/:jobId', optionalAuthenticate, updateSharedRmgJob);
router.delete('/public/:token/rmg-jobs/:jobId', optionalAuthenticate, deleteSharedRmgJob);
router.post('/public/:token/autonomous-jobs', optionalAuthenticate, createSharedAutonomousJob);
router.patch('/public/:token/autonomous-jobs/:jobId', optionalAuthenticate, updateSharedAutonomousJob);
router.delete('/public/:token/autonomous-jobs/:jobId', optionalAuthenticate, deleteSharedAutonomousJob);
router.post('/public/:token/media-aviation-jobs', optionalAuthenticate, createSharedMediaAviationJob);
router.patch('/public/:token/media-aviation-jobs/:jobId', optionalAuthenticate, updateSharedMediaAviationJob);
router.delete('/public/:token/media-aviation-jobs/:jobId', optionalAuthenticate, deleteSharedMediaAviationJob);
router.post('/public/:token/research-apps', optionalAuthenticate, createSharedResearchApp);
router.patch('/public/:token/research-apps/:jobId', optionalAuthenticate, updateSharedResearchApp);
router.delete('/public/:token/research-apps/:jobId', optionalAuthenticate, deleteSharedResearchApp);

// Authenticated owner & viewer routes
router.use(authenticate, requireVerifiedEmail);
router.get('/with-me', listSharedWithMe);
router.get('/connections', listConnectedViewers);
router.get('/', listMyShareLinks);
router.post('/', createShareLink);
router.patch('/:id', updateShareLink);
router.delete('/:id', deleteShareLink);

export default router;
