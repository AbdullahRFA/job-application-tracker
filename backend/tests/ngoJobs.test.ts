import test from 'node:test';
import assert from 'node:assert/strict';
import { NgoContractType, NgoOrgType } from '@prisma/client';
import { createNgoJobSchema, getNgoComplianceFlags } from '../src/validators/ngoJobValidator';

test('createNgoJobSchema validates Bangladesh NGO, INGO, and UN job circular fields', () => {
  const valid = createNgoJobSchema.safeParse({
    organizationName: 'Save the Children in Bangladesh',
    orgType: NgoOrgType.INGO,
    postName: 'MEAL Officer',
    contractType: NgoContractType.FIXED_TERM_PROJECT,
    contractDuration: '12 months',
    renewableOnFunding: true,
    projectName: 'Rohingya Education & Child Protection Response',
    donorName: 'UNICEF / ECHO',
    dutyStation: 'Ukhiya, Cox’s Bazar',
    travelPercentage: '40% field travel',
    motorcycleLicenseRequired: true,
    thematicArea: 'MEAL / Child Protection',
    digitalTools: 'KoboToolbox, ODK, Power BI',
    salaryOrBand: 'Band D',
    isRollingBasis: true,
    applicationFormat: 'Cover Letter + CV via Workday',
    safeguardingPseahRequired: true,
    closingDate: '2026-12-25T23:59:00.000Z',
  });
  assert.equal(valid.success, true);

  const missingOrg = createNgoJobSchema.safeParse({
    postName: 'MEAL Officer',
    closingDate: '2026-12-25T23:59:00.000Z',
  });
  assert.equal(missingOrg.success, false);
});

test('getNgoComplianceFlags highlights rolling basis, emergency response, motorcycle license, and PSEAH', () => {
  const flags = getNgoComplianceFlags({
    isRollingBasis: true,
    contractType: NgoContractType.EMERGENCY_RESPONSE,
    motorcycleLicenseRequired: true,
    safeguardingPseahRequired: true,
    applicationFormat: 'UN P11 + Cover Letter',
  });

  assert.equal(flags.isRollingBasis, true);
  assert.equal(flags.isEmergencyResponse, true);
  assert.equal(flags.motorcycleLicenseRequired, true);
  assert.equal(flags.safeguardingPseahRequired, true);
  assert.equal(flags.reminders.length, 5);
});
