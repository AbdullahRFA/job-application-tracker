import { Router } from 'express';
import { RoleName } from '@prisma/client';
import {
  assignUserRole,
  exportLogsCsv,
  getAdminOverview,
  getAuditLogs,
  getSettings,
  getSuspiciousActivityAlerts,
  getUserActivity,
  listRolesAndPermissions,
  listUsers,
  patchSettings,
  updateRolePermissions,
  updateUserStatus,
} from '../controllers/adminController';
import { authenticate, requireRole, requireVerifiedEmail } from '../middlewares/authMiddleware';

const router = Router();

router.use(authenticate, requireVerifiedEmail, requireRole(RoleName.ADMIN, RoleName.SUPER_ADMIN));

// Admin & Super Admin routes
router.get('/overview', getAdminOverview);
router.get('/users', listUsers);
router.get('/users/:id/activity', getUserActivity);
router.patch('/users/:id/status', updateUserStatus);
router.get('/audit-logs', getAuditLogs);
router.get('/alerts', getSuspiciousActivityAlerts);
router.get('/logs/export', exportLogsCsv);

// Super Admin-only routes (AC-02: Admin receives HTTP 403)
router.patch('/users/:id/role', requireRole(RoleName.SUPER_ADMIN), assignUserRole);
router.get('/roles', requireRole(RoleName.SUPER_ADMIN), listRolesAndPermissions);
router.patch('/roles/:roleName/permissions', requireRole(RoleName.SUPER_ADMIN), updateRolePermissions);
router.get('/settings', requireRole(RoleName.SUPER_ADMIN), getSettings);
router.patch('/settings', requireRole(RoleName.SUPER_ADMIN), patchSettings);

export default router;
