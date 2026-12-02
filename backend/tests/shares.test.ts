import test from 'node:test';
import assert from 'node:assert/strict';
import { SharePermission, ShareScope } from '@prisma/client';
import { createShareSchema, updateShareSchema } from '../src/validators/shareValidator';

test('createShareSchema allows ALL scope without applicationIds and requires IDs for SELECTED scope', () => {
  const allValid = createShareSchema.safeParse({
    scope: ShareScope.ALL,
    permission: SharePermission.VIEW,
  });
  assert.equal(allValid.success, true);

  const selectedMissingIds = createShareSchema.safeParse({
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    applicationIds: [],
  });
  assert.equal(selectedMissingIds.success, false);

  const selectedValid = createShareSchema.safeParse({
    scope: ShareScope.SELECTED,
    permission: SharePermission.EDIT,
    applicationIds: ['550e8400-e29b-41d4-a716-446655440000'],
  });
  assert.equal(selectedValid.success, true);
});

test('updateShareSchema validates permission toggle and active flag', () => {
  assert.equal(updateShareSchema.safeParse({ permission: SharePermission.EDIT, isActive: false }).success, true);
  assert.equal(updateShareSchema.safeParse({ permission: 'ADMIN' }).success, false);
});
