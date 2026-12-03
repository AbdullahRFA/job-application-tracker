import test from 'node:test';
import assert from 'node:assert/strict';
import { RoleName, ShareCategory, UserStatus } from '@prisma/client';
import {
  adminRecordsQuerySchema,
  adminToggleShareSchema,
  assignUserRoleSchema,
  updateSystemSettingsSchema,
  updateUserStatusSchema,
  updateUserTrackersSchema,
} from '../src/validators/adminValidator';
import { requireRole } from '../src/middlewares/authMiddleware';
import { AppError } from '../src/utils/appError';

test('adminValidator validates user status, role assignment, and settings bounds', () => {
  assert.equal(updateUserStatusSchema.safeParse({ status: UserStatus.SUSPENDED, reason: 'Policy violation' }).success, true);
  assert.equal(assignUserRoleSchema.safeParse({ role: RoleName.ADMIN }).success, true);
  assert.equal(assignUserRoleSchema.safeParse({ role: 'INVALID_ROLE' }).success, false);
  assert.equal(updateSystemSettingsSchema.safeParse({ maxFailedLoginAttempts: 0 }).success, false);
  assert.equal(updateSystemSettingsSchema.safeParse({ sessionIdleTimeoutMinutes: 45 }).success, true);
});

test('FR-AUTH-05: User cannot access Admin routes (403 Forbidden)', () => {
  const middleware = requireRole(RoleName.ADMIN, RoleName.SUPER_ADMIN);
  const req = {
    user: {
      id: 'u-1',
      email: 'user@example.com',
      name: 'User',
      role: RoleName.USER,
      isEmailVerified: true,
    },
  } as Parameters<typeof middleware>[0];
  const res = {} as Parameters<typeof middleware>[1];

  let errCaptured: unknown;
  middleware(req, res, (err?: unknown) => {
    errCaptured = err;
  });

  assert.ok(errCaptured instanceof AppError);
  assert.equal((errCaptured as AppError).statusCode, 403);
});

test('adminValidator validates tracker preferences, share toggle, and record queries', () => {
  assert.equal(updateUserTrackersSchema.safeParse({ enabledTrackers: [ShareCategory.RESEARCH, ShareCategory.GOVT] }).success, true);
  assert.equal(updateUserTrackersSchema.safeParse({ enabledTrackers: [] }).success, false);
  assert.equal(adminToggleShareSchema.safeParse({ isActive: false }).success, true);
  assert.equal(adminRecordsQuerySchema.safeParse({ category: ShareCategory.RESEARCH, page: 1 }).success, true);
});
