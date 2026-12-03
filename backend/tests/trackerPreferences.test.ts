import test from 'node:test';
import assert from 'node:assert/strict';
import { ShareCategory } from '@prisma/client';
import { registerSchema, updateProfileSchema } from '../src/validators/authValidator';

test('registerSchema accepts single, multiple, or all enabledTrackers and rejects empty array', () => {
  const single = registerSchema.safeParse({
    name: 'Sakib',
    email: 'sakib@example.com',
    password: 'StrongPassword1!',
    enabledTrackers: [ShareCategory.GOVT],
  });
  assert.equal(single.success, true);

  const multi = registerSchema.safeParse({
    name: 'Sakib',
    email: 'sakib@example.com',
    password: 'StrongPassword1!',
    enabledTrackers: [ShareCategory.TECH, ShareCategory.RESEARCH, ShareCategory.BANK],
  });
  assert.equal(multi.success, true);

  const empty = registerSchema.safeParse({
    name: 'Sakib',
    email: 'sakib@example.com',
    password: 'StrongPassword1!',
    enabledTrackers: [],
  });
  assert.equal(empty.success, false);
});

test('updateProfileSchema validates enabledTrackers selection', () => {
  const valid = updateProfileSchema.safeParse({
    enabledTrackers: [ShareCategory.GOVT, ShareCategory.RESEARCH],
  });
  assert.equal(valid.success, true);

  const empty = updateProfileSchema.safeParse({
    enabledTrackers: [],
  });
  assert.equal(empty.success, false);
});
