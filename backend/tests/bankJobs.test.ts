import test from 'node:test';
import assert from 'node:assert/strict';
import { BankCareerTrack, BankCategory } from '@prisma/client';
import { createBankJobSchema, getBankComplianceFlags } from '../src/validators/bankJobValidator';

test('createBankJobSchema validates Bangladesh govt (BSC) and private/Islamic bank job fields', () => {
  const valid = createBankJobSchema.safeParse({
    bankName: 'Sonali Bank PLC (BSC Combined)',
    bankCategory: BankCategory.GOVT_BSC,
    postName: 'Senior Officer (General)',
    careerTrack: BankCareerTrack.OFFICER_GENERAL,
    isPermanent: true,
    salaryOrGrade: 'Grade-9 (22,000 - 53,060 BDT)',
    postingScope: 'Anywhere in Bangladesh',
    thirdDivisionBan: true,
    ageLimit: 'Max 30 years (32 for FF/PH)',
    bbJobId: '10198',
    bbCvIdRequired: true,
    feeAmount: 'BDT 200',
    paymentMethod: 'Rocket / Nagad / bKash',
    admitCardWindow: '5-10 day download window on erecruitment.bb.org.bd',
    cleanCibRequired: true,
    portalUrl: 'https://erecruitment.bb.org.bd',
    closingDate: '2026-12-28T23:59:00.000Z',
  });
  assert.equal(valid.success, true);

  const missingBank = createBankJobSchema.safeParse({
    postName: 'MTO',
    closingDate: '2026-12-28T23:59:00.000Z',
  });
  assert.equal(missingBank.success, false);
});

test('getBankComplianceFlags highlights BB CV ID, 3rd-div ban, service bond, and CIB check', () => {
  const flags = getBankComplianceFlags({
    bankCategory: BankCategory.GOVT_BSC,
    bbCvIdRequired: true,
    thirdDivisionBan: true,
    serviceBondDetails: '2-year non-judicial stamp bond (BDT 2 lakh)',
    cleanCibRequired: true,
    admitCardWindow: '5-10 day window',
  });

  assert.equal(flags.isBbCentralized, true);
  assert.equal(flags.thirdDivisionBan, true);
  assert.equal(flags.hasServiceBond, true);
  assert.equal(flags.cleanCibRequired, true);
  assert.equal(flags.reminders.length, 5);
});
