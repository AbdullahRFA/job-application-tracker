import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ResearchAppStatus,
  ResearchFundingType,
  ResearchOutreachStatus,
  ResearchTrack,
} from '@prisma/client';
import {
  createResearchAppSchema,
  getResearchComplianceFlags,
} from '../src/validators/researchAppValidator';

test('createResearchAppSchema validates Research Project, Thesis, and PhD fields', () => {
  const valid = createResearchAppSchema.safeParse({
    institutionName: 'ETH Zurich',
    projectTitle: 'PhD in Federated Graph Learning for Clinical Diagnostics',
    track: ResearchTrack.PHD_APPLICATION,
    researchArea: 'Machine Learning & Healthcare',
    supervisorName: 'Prof. Dr. Elena Vance',
    supervisorEmail: 'elena.vance@inf.ethz.ch',
    outreachStatus: ResearchOutreachStatus.POSITIVE_REPLY,
    fundingType: ResearchFundingType.FULLY_FUNDED_GRA_TA,
    stipendOrGrant: 'CHF 52,000/yr + Tuition Waiver',
    proposalOrSopStatus: 'Final SOP reviewed (1,800 words)',
    lorStatus: '3/3 submitted',
    testScoresReq: 'IELTS 7.5 (Waived for MS in English)',
    methodologyOrTools: 'PyTorch, Flower, Differential Privacy',
    ethicsOrIrbReq: true,
    feeWaiverOrFee: 'CHF 150 (Fee Waiver Approved)',
    countryOrLocation: 'Zurich, Switzerland',
    portalUrl: 'https://www.ethz.ch/en/doctorate.html',
    closingDate: '2026-12-15T23:59:00Z',
    status: ResearchAppStatus.PROPOSAL_SOP_DRAFTING,
  });

  assert.equal(valid.success, true);

  const invalid = createResearchAppSchema.safeParse({
    institutionName: '',
    projectTitle: '',
    supervisorEmail: 'not-an-email',
    closingDate: 'invalid-date',
  });
  assert.equal(invalid.success, false);
});

test('getResearchComplianceFlags highlights supervisor outreach, pending SOP/LOR, and IRB ethics', () => {
  const flags = getResearchComplianceFlags({
    track: ResearchTrack.PHD_APPLICATION,
    supervisorName: 'Dr. Mahmudul Hasan',
    outreachStatus: ResearchOutreachStatus.NOT_CONTACTED,
    fundingType: ResearchFundingType.FULLY_FUNDED_GRA_TA,
    stipendOrGrant: '$30,000/yr GRA',
    proposalOrSopStatus: 'Draft v1 (pending PI feedback)',
    lorStatus: '1/3 submitted',
    testScoresReq: 'IELTS 7.0+, GRE Optional',
    ethicsOrIrbReq: true,
    feeWaiverOrFee: '$75 (Waiver Requested)',
  });

  assert.equal(flags.needsSupervisorOutreach, true);
  assert.equal(flags.isFundedTrack, true);
  assert.equal(flags.requiresEthicsOrIrb, true);
  assert.equal(flags.hasPendingSopOrLor, true);
  assert.ok(flags.reminders.some((r) => r.includes('Dr. Mahmudul Hasan')));
  assert.ok(flags.reminders.some((r) => r.includes('IRB')));
  assert.ok(flags.reminders.some((r) => r.includes('LORs: 1/3 submitted')));
});
