import test from 'node:test';
import assert from 'node:assert/strict';
import { RoleName } from '@prisma/client';
import {
  signAccessToken,
  signPurposeToken,
  signRefreshToken,
  verifyAccessToken,
  verifyPurposeToken,
  verifyRefreshToken,
} from '../src/utils/jwt';
import { googleLoginSchema, registerSchema } from '../src/validators/authValidator';
import { requireRole } from '../src/middlewares/authMiddleware';
import { getSystemSettings, updateSystemSettings } from '../src/services/settingsService';
import { AppError } from '../src/utils/appError';
import { normalizeVerifiedGoogleProfile } from '../src/services/googleAuthService';

test('JWT access, refresh, and purpose tokens sign and verify correctly', () => {
  const access = signAccessToken({
    sub: 'user-123',
    email: 'test@example.com',
    role: RoleName.USER,
    name: 'Test User',
    isEmailVerified: true,
  });
  const decodedAccess = verifyAccessToken(access);
  assert.equal(decodedAccess.sub, 'user-123');
  assert.equal(decodedAccess.role, RoleName.USER);

  const refresh = signRefreshToken('user-123');
  const decodedRefresh = verifyRefreshToken(refresh);
  assert.equal(decodedRefresh.sub, 'user-123');
  assert.equal(decodedRefresh.tokenType, 'refresh');

  const verifyTok = signPurposeToken('user-123', 'test@example.com', 'email-verify', '1h');
  const decodedVerify = verifyPurposeToken(verifyTok, 'email-verify');
  assert.equal(decodedVerify.email, 'test@example.com');

  assert.throws(() => verifyPurposeToken(verifyTok, 'password-reset'));
});

test('registerSchema enforces strong password and valid email', () => {
  const weak = registerSchema.safeParse({
    name: 'Alice',
    email: 'alice@example.com',
    password: 'password123',
  });
  assert.equal(weak.success, false);

  const strong = registerSchema.safeParse({
    name: 'Alice',
    email: 'Alice@Example.com',
    password: 'Password@2026',
  });
  assert.equal(strong.success, true);
  if (strong.success) {
    assert.equal(strong.data.email, 'alice@example.com');
  }
});

test('Google login requires a credential and accepts only verified email claims', () => {
  assert.equal(googleLoginSchema.safeParse({ credential: '' }).success, false);
  assert.equal(googleLoginSchema.safeParse({ credential: 'signed-id-token' }).success, true);

  assert.throws(
    () => normalizeVerifiedGoogleProfile({ sub: 'google-user', email: 'user@example.com', email_verified: false }),
    (error: unknown) => error instanceof AppError && error.statusCode === 401
  );
  assert.deepEqual(
    normalizeVerifiedGoogleProfile({
      sub: 'google-user',
      email: 'User@Example.com',
      email_verified: true,
      name: ' Example User ',
    }),
    { email: 'user@example.com', name: 'Example User' }
  );
});

test('AC-02: requireRole returns 403 AppError when Admin accesses Super Admin route', () => {
  const middleware = requireRole(RoleName.SUPER_ADMIN);
  const req = {
    user: {
      id: 'admin-1',
      email: 'admin@example.com',
      name: 'Admin',
      role: RoleName.ADMIN,
      isEmailVerified: true,
    },
  } as Parameters<typeof middleware>[0];
  const res = {} as Parameters<typeof middleware>[1];

  let capturedErr: unknown;
  middleware(req, res, (err?: unknown) => {
    capturedErr = err;
  });

  assert.ok(capturedErr instanceof AppError);
  assert.equal((capturedErr as AppError).statusCode, 403);
});

test('system settings update and retrieve configurable security thresholds', () => {
  const updated = updateSystemSettings({
    maxFailedLoginAttempts: 3,
    sessionIdleTimeoutMinutes: 20,
  });
  assert.equal(updated.maxFailedLoginAttempts, 3);
  assert.equal(updated.sessionIdleTimeoutMinutes, 20);
  assert.equal(getSystemSettings().maxFailedLoginAttempts, 3);
});
