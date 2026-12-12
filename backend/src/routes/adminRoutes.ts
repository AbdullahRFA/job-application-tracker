import { Router } from 'express';
import { RoleName } from '@prisma/client';
import {
  assignUserRole,
  deleteShareLinkAdmin,
  deleteTrackerRecordAdmin,
  deleteUserByAdmin,
  exportLogsCsv,
  getAdminOverview,
  getAuditLogs,
  getSettings,
  getSuspiciousActivityAlerts,
  getUserActivity,
  getUserProfileByAdmin,
  getVisitorAnalytics,
  listAllShareLinksAdmin,
  listRolesAndPermissions,
  listTrackerRecordsAdmin,
  listUsers,
  patchSettings,
  toggleShareLinkAdmin,
  unlockUserAccount,
  updateRolePermissions,
  updateUserStatus,
  updateUserTrackersByAdmin,
  verifyUserEmailByAdmin,
} from '../controllers/adminController';
import { authenticate, requireRole, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail, requireRole(RoleName.ADMIN, RoleName.SUPER_ADMIN));

// Admin & Super Admin routes
router.get('/overview', getAdminOverview);
router.get('/visitors', getVisitorAnalytics);
router.get('/users', listUsers);
router.get('/users/:id/profile', getUserProfileByAdmin);
router.get('/users/:id/activity', getUserActivity);
router.patch('/users/:id/status', updateUserStatus);
router.post('/users/:id/unlock', unlockUserAccount);
router.post('/users/:id/verify-email', verifyUserEmailByAdmin);
router.patch('/users/:id/trackers', updateUserTrackersByAdmin);
router.get('/shares', listAllShareLinksAdmin);
router.patch('/shares/:id', toggleShareLinkAdmin);
router.delete('/shares/:id', deleteShareLinkAdmin);
router.get('/records', listTrackerRecordsAdmin);
router.delete('/records/:category/:id', deleteTrackerRecordAdmin);
router.get('/audit-logs', getAuditLogs);
router.get('/alerts', getSuspiciousActivityAlerts);
router.get('/logs/export', exportLogsCsv);

// Super Admin-only routes (AC-02: Admin receives HTTP 403)
router.delete('/users/:id', requireRole(RoleName.SUPER_ADMIN), deleteUserByAdmin);
router.patch('/users/:id/role', requireRole(RoleName.SUPER_ADMIN), assignUserRole);
router.get('/roles', requireRole(RoleName.SUPER_ADMIN), listRolesAndPermissions);
router.patch('/roles/:roleName/permissions', requireRole(RoleName.SUPER_ADMIN), updateRolePermissions);
router.get('/settings', requireRole(RoleName.SUPER_ADMIN), getSettings);
router.patch('/settings', requireRole(RoleName.SUPER_ADMIN), patchSettings);

export default router;
