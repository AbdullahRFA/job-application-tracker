import test from 'node:test';
import assert from 'node:assert/strict';
import { CorporateCompanyType, CorporateRoleTrack } from '@prisma/client';
import {
  createCorporateJobSchema,
  getCorporateComplianceFlags,
} from '../src/validators/corporateJobValidator';

test('createCorporateJobSchema validates Bangladesh Private Corporate, FMCG, and MNC job fields', () => {
  const valid = createCorporateJobSchema.safeParse({
    companyName: 'Unilever Bangladesh Limited',
    companyType: CorporateCompanyType.MNC,
    postName: 'UFLP Management Trainee',
    roleTrack: CorporateRoleTrack.MANAGEMENT_TRAINEE,
    businessUnitSbu: 'Home & Personal Care',
    workLocation: 'Dhaka HQ (Gulshan)',
    workweekSchedule: '5-day (Sun–Thu, Hybrid)',
    degreeAndCgpaReq: 'BBA/MBA or B.Sc Engg, CGPA 3.30+/4.00',
    technicalTools: 'Advanced Excel, Power BI',
    ageAndExpWindow: '0–1 year experience',
    atsPortalType: 'Workday',
    assessmentStages: 'Gamified Cognitive Test -> Video Interview -> Assessment Center -> Panel',
    closingDate: '2026-12-30T23:59:00.000Z',
  });
  assert.equal(valid.success, true);

  const missingCompany = createCorporateJobSchema.safeParse({
    postName: 'TSO',
    closingDate: '2026-12-30T23:59:00.000Z',
  });
  assert.equal(missingCompany.success, false);
});

test('getCorporateComplianceFlags highlights third-party payroll, MT track, global ATS, and bond', () => {
  const flags = getCorporateComplianceFlags({
    companyType: CorporateCompanyType.MNC,
    roleTrack: CorporateRoleTrack.MANAGEMENT_TRAINEE,
    isThirdPartyPayroll: true,
    atsPortalType: 'Workday',
    serviceBondOrNotice: '1-year training bond',
  });

  assert.equal(flags.isThirdPartyPayroll, true);
  assert.equal(flags.isManagementTrainee, true);
  assert.equal(flags.usesGlobalAts, true);
  assert.equal(flags.hasServiceBond, true);
  assert.equal(flags.reminders.length, 4);
});
