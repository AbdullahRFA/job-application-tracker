import test from 'node:test';
import assert from 'node:assert/strict';
import { DefenseEntryLevel, DefenseForceBranch } from '@prisma/client';
import {
  createDefenseJobSchema,
  getDefenseComplianceFlags,
} from '../src/validators/defenseJobValidator';

test('createDefenseJobSchema validates Bangladesh Defense, Paramilitary, and Law Enforcement fields', () => {
  const valid = createDefenseJobSchema.safeParse({
    forceName: 'Bangladesh Army',
    forceBranch: DefenseForceBranch.ARMY,
    postOrCourseName: '96 BMA Long Course',
    entryLevel: DefenseEntryLevel.COMMISSIONED_OFFICER,
    heightReq: 'Male 5\'4", Female 5\'2"',
    chestReq: '30" normal / 32" expanded',
    weightBmiRule: 'As per BMA height-age BMI chart',
    eyesightAndMedical: '6/6 vision, no color blindness, no flat feet',
    ageBracket: '17–21 years',
    maritalStatusRule: 'Strictly Unmarried',
    citizenshipRule: 'Bangladeshi by birth',
    educationGpaReq: 'SSC & HSC min GPA 5.00 / 4.50 (Appeared allowed)',
    portalUrl: 'https://joinbangladesharmy.army.mil.bd',
    closingDate: '2026-12-31T23:59:00.000Z',
  });
  assert.equal(valid.success, true);

  const missingForce = createDefenseJobSchema.safeParse({
    postOrCourseName: 'Police Constable',
    closingDate: '2026-12-31T23:59:00.000Z',
  });
  assert.equal(missingForce.success, false);
});

test('getDefenseComplianceFlags highlights ISSB, unmarried rule, driving license, district reporting, and originals', () => {
  const flags = getDefenseComplianceFlags({
    entryLevel: DefenseEntryLevel.COMMISSIONED_OFFICER,
    maritalStatusRule: 'Strictly Unmarried',
    drivingLicenseRequired: true,
    permanentDistrict: 'Dhaka',
    reportingVenue: 'Dhaka Cantonment Ground',
    requiredDocuments: 'Original SSC/HSC certificates, NID, 8 passport photos',
  });

  assert.equal(flags.requiresIssb, true);
  assert.equal(flags.strictUnmarried, true);
  assert.equal(flags.drivingLicenseRequired, true);
  assert.equal(flags.requiresDistrictReporting, true);
  assert.equal(flags.reminders.length, 5);
});
