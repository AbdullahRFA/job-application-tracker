import test from 'node:test';
import assert from 'node:assert/strict';
import { Application, ApplicationStatus, CompanyTier } from '@prisma/client';
import { createApplicationSchema } from '../src/validators/applicationValidator';
import { escapeCsvCell, parseCsv, toCsv } from '../src/utils/csv';
import { enrichApplication } from '../src/controllers/applicationController';

test('FR-APP-09: validates jobPostLink URL and hrContact email', () => {
  const invalidUrl = createApplicationSchema.safeParse({
    companyName: 'Acme Corp',
    jobRole: 'Software Engineer',
    deadline: '2026-12-15T12:00:00Z',
    jobPostLink: 'not-a-url',
  });
  assert.equal(invalidUrl.success, false);

  const invalidEmail = createApplicationSchema.safeParse({
    companyName: 'Acme Corp',
    jobRole: 'Software Engineer',
    deadline: '2026-12-15T12:00:00Z',
    hrContact: 'not-an-email',
  });
  assert.equal(invalidEmail.success, false);

  const valid = createApplicationSchema.safeParse({
    companyName: 'Acme Corp',
    tier: CompanyTier.TIER_1,
    jobRole: 'Backend Engineer',
    deadline: '2026-12-15T12:00:00Z',
    status: ApplicationStatus.NOT_APPLIED_YET,
    jobPostLink: 'https://acme.example.com/jobs/123',
    hrContact: 'hr@acme.example.com',
    jobDescription: 'Build scalable Node.js APIs',
    approxJoiningDate: '2027-01-15',
    salaryRange: 40000,
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.salaryRange, '40000');
  }

  const optionalOmitted = createApplicationSchema.safeParse({
    companyName: 'Beta Corp',
    jobRole: 'Frontend Engineer',
    deadline: '2026-12-20T12:00:00Z',
    jobDescription: '',
    approxJoiningDate: '',
    salaryRange: 'free',
  });
  assert.equal(optionalOmitted.success, true);
  if (optionalOmitted.success) {
    assert.equal(optionalOmitted.data.jobDescription, null);
    assert.equal(optionalOmitted.data.approxJoiningDate, null);
    assert.equal(optionalOmitted.data.salaryRange, 'free');
  }
});

test('FR-APP-05: enrichApplication flags overdue active applications only', () => {
  const now = new Date('2026-11-29T12:00:00Z');
  const baseApp: Application = {
    id: 'app-1',
    userId: 'user-1',
    companyName: 'Acme',
    tier: CompanyTier.TIER_1,
    jobRole: 'Engineer',
    deadline: new Date('2026-11-28T12:00:00Z'),
    status: ApplicationStatus.IN_PROGRESS,
    jobPostLink: null,
    hrContact: null,
    jobDescription: null,
    approxJoiningDate: null,
    salaryRange: null,
    feedback: null,
    action: null,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    updatedAt: new Date('2026-11-01T00:00:00Z'),
  };

  assert.equal(enrichApplication(baseApp, now).isOverdue, true);
  assert.equal(
    enrichApplication({ ...baseApp, status: ApplicationStatus.OFFER_RECEIVED }, now).isOverdue,
    false
  );
  assert.equal(
    enrichApplication({ ...baseApp, deadline: new Date('2026-12-05T12:00:00Z') }, now).isOverdue,
    false
  );
});

test('FR-APP-10 & FR-APP-11: CSV roundtrip and formula injection protection', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  const csv = toCsv(
    ['companyName', 'jobRole', 'tier'],
    [['Acme, Inc.', 'Senior "Dev"', 'TIER_1']]
  );
  const parsed = parseCsv(csv);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].companyName, 'Acme, Inc.');
  assert.equal(parsed[0].jobRole, 'Senior "Dev"');
  assert.equal(parsed[0].tier, 'TIER_1');
});
