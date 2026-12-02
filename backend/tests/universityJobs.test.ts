import test from 'node:test';
import assert from 'node:assert/strict';
import { UniversityPostType, UniversitySector, UniversitySubmissionMode } from '@prisma/client';
import {
  createUniversityJobSchema,
  getUniversityComplianceFlags,
} from '../src/validators/universityJobValidator';

test('createUniversityJobSchema validates Bangladesh public & private university job circular fields', () => {
  const valid = createUniversityJobSchema.safeParse({
    universityName: 'Bangladesh University of Engineering and Technology (BUET)',
    sector: UniversitySector.PUBLIC,
    postName: 'Lecturer',
    department: 'Computer Science and Engineering',
    faculty: 'Faculty of Electrical and Electronic Engineering',
    postType: UniversityPostType.PERMANENT,
    payScaleOrSalary: 'Grade-9 (22,000 - 53,060 BDT)',
    thirdDivisionBan: true,
    submissionMode: UniversitySubmissionMode.ONLINE_AND_HARDCOPY,
    hardcopySets: 8,
    prescribedFormRequired: true,
    nocRequired: true,
    closingDate: '2026-12-30T17:00:00.000Z',
  });
  assert.equal(valid.success, true);

  const missingUniversity = createUniversityJobSchema.safeParse({
    postName: 'Lecturer',
    closingDate: '2026-12-30T17:00:00.000Z',
  });
  assert.equal(missingUniversity.success, false);
});

test('getUniversityComplianceFlags highlights 3rd-division ban, hardcopy sets, prescribed form, and NOC', () => {
  const flags = getUniversityComplianceFlags({
    submissionMode: UniversitySubmissionMode.ONLINE_AND_HARDCOPY,
    hardcopySets: 8,
    thirdDivisionBan: true,
    prescribedFormRequired: true,
    prescribedFormUrl: null,
    nocRequired: true,
  });

  assert.equal(flags.requiresHardcopy, true);
  assert.equal(flags.thirdDivisionBan, true);
  assert.equal(flags.prescribedFormRequired, true);
  assert.equal(flags.nocRequired, true);
  assert.equal(flags.reminders.length, 4);
});
