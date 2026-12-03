import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MediaAviationHiringMode,
  MediaAviationSector,
} from '@prisma/client';
import {
  createMediaAviationJobSchema,
  getMediaAviationComplianceFlags,
} from '../src/validators/mediaAviationJobValidator';

test('createMediaAviationJobSchema validates Bangladesh Media, Aviation & Hospitality job fields', () => {
  const valid = createMediaAviationJobSchema.parse({
    organizationName: 'US-Bangla Airlines',
    postName: 'Cabin Crew (Flight Steward)',
    sector: MediaAviationSector.AVIATION,
    departmentOrRoleTrack: 'Cabin Crew / In-Flight Service',
    caabLicenseOrMedical: 'CAAB Security Clearance & Class-1 Medical',
    physicalGroomingRule: "Height 5'3\" (F) / 5'8\" (M), 212cm arm reach, 6/6 vision, swimming",
    ageAndMaritalRule: '18–25 years, Unmarried',
    serviceBondRule: '3-year initial training bond',
    hiringMode: MediaAviationHiringMode.WALK_IN_GROOMING_SCREENING,
    auditionOrWalkInVenue: 'Baridhara Head Office, Dhaka',
    shiftRosterRule: 'Irregular flight rosters, layovers & night duties',
    closingDate: '2026-12-30T17:00:00.000Z',
  });

  assert.equal(valid.organizationName, 'US-Bangla Airlines');
  assert.equal(valid.sector, MediaAviationSector.AVIATION);
  assert.equal(valid.hiringMode, MediaAviationHiringMode.WALK_IN_GROOMING_SCREENING);
});

test('getMediaAviationComplianceFlags highlights CAAB license, physical grooming, portfolio, walk-in, bond, and shifts', () => {
  const flags = getMediaAviationComplianceFlags({
    sector: MediaAviationSector.MEDIA_BROADCAST,
    caabLicenseOrMedical: 'CAAB Part-66 AML',
    physicalGroomingRule: 'Camera presence + formal grooming',
    portfolioOrShowreelReq: 'Screen-test video + 3 published bylines',
    hiringMode: MediaAviationHiringMode.AUDITION_OR_SCREEN_TEST,
    auditionOrWalkInVenue: 'Tejgaon Studio, Dhaka',
    serviceBondRule: '2-year bond',
    shiftRosterRule: '24/7 newsroom rotational shifts',
  });

  assert.equal(flags.requiresCaabLicense, true);
  assert.equal(flags.hasGroomingOrPhysicalRule, true);
  assert.equal(flags.requiresPortfolioOrShowreel, true);
  assert.equal(flags.isWalkInOrAudition, true);
  assert.equal(flags.reminders.length, 6);
});
