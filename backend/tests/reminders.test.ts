import test from 'node:test';
import assert from 'node:assert/strict';
import { formatLeadTime } from '../src/services/emailService';
import { updateProfileSchema } from '../src/validators/authValidator';

test('formatLeadTime formats minutes, hours, and days cleanly', () => {
  assert.equal(formatLeadTime(30), '30 minutes');
  assert.equal(formatLeadTime(1), '1 minute');
  assert.equal(formatLeadTime(360), '6 hours');
  assert.equal(formatLeadTime(60), '1 hour');
  assert.equal(formatLeadTime(1440), '1 day');
  assert.equal(formatLeadTime(2880), '2 days');
});

test('updateProfileSchema validates custom reminderLeadMinutes bounds', () => {
  assert.equal(updateProfileSchema.safeParse({ reminderLeadMinutes: 360 }).success, true);
  assert.equal(updateProfileSchema.safeParse({ reminderLeadMinutes: 1 }).success, true);
  assert.equal(updateProfileSchema.safeParse({ reminderLeadMinutes: 43200 }).success, true);
  assert.equal(updateProfileSchema.safeParse({ reminderLeadMinutes: 0 }).success, false);
  assert.equal(updateProfileSchema.safeParse({ reminderLeadMinutes: 50000 }).success, false);
});
