import test from 'node:test';
import assert from 'node:assert/strict';
import { sendDeadlineReminderEmail } from '../src/services/emailService';

test('FR-NOT-02: sendDeadlineReminderEmail falls back gracefully when SMTP is not configured', async () => {
  const result = await sendDeadlineReminderEmail('seeker@example.com', 'Jane Doe', [
    {
      companyName: 'Acme Corp',
      jobRole: 'Frontend Engineer',
      deadline: new Date('2026-12-01T12:00:00Z'),
      action: 'Submit take-home assignment',
    },
  ]);

  assert.equal(typeof result.delivered, 'boolean');
  assert.equal(result.delivered, false);
});
