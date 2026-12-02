import { Router } from 'express';
import {
  createShareLink,
  createSharedApplication,
  deleteShareLink,
  deleteSharedApplication,
  getPublicShare,
  listConnectedViewers,
  listMyShareLinks,
  listSharedWithMe,
  updateShareLink,
  updateSharedApplication,
} from '../controllers/shareController';
import { authenticate, optionalAuthenticate, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

// Public / shared link routes (optional auth auto-connects logged-in viewers)
router.get('/public/:token', optionalAuthenticate, getPublicShare);
router.post('/public/:token/applications', optionalAuthenticate, createSharedApplication);
router.patch('/public/:token/applications/:appId', optionalAuthenticate, updateSharedApplication);
router.delete('/public/:token/applications/:appId', optionalAuthenticate, deleteSharedApplication);

// Authenticated owner & viewer routes
router.use(authenticate, requireVerifiedEmail);
router.get('/with-me', listSharedWithMe);
router.get('/connections', listConnectedViewers);
router.get('/', listMyShareLinks);
router.post('/', createShareLink);
router.patch('/:id', updateShareLink);
router.delete('/:id', deleteShareLink);

export default router;
