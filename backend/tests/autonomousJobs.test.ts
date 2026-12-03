import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AutonomousAppointmentType,
  AutonomousBodyType,
  AutonomousExamAuthority,
} from '@prisma/client';
import {
  createAutonomousJobSchema,
  getAutonomousComplianceFlags,
} from '../src/validators/autonomousJobValidator';

test('createAutonomousJobSchema validates Bangladesh Autonomous & Utility job fields', () => {
  const valid = createAutonomousJobSchema.parse({
    organizationName: 'PGCB (Power Grid Company of Bangladesh)',
    postName: 'Assistant Engineer (EEE)',
    bodyType: AutonomousBodyType.POWER_UTILITY,
    appointmentType: AutonomousAppointmentType.CONTRACTUAL_RENEWABLE,
    contractDurationRule: '5 years contractual, renewable up to age 60, CPF + Gratuity',
    payScaleType: 'Corporate Pay Scale + 50% House Rent + Technical Allowance',
    minCgpaRule: 'CGPA >= 3.50/4.00, SSC/HSC GPA 4.00+, no 3rd division',
    degreeAccreditationRule: 'B.Sc. in EEE from UGC-approved & BAETE-accredited university',
    examAuthority: AutonomousExamAuthority.BUET,
    examPattern: 'BUET Analytical + Departmental Written + Viva',
    applicationFee: 'BDT 1,500 via bKash/Nagad',
    nocRequired: true,
    closingDate: '2026-12-30T17:00:00.000Z',
  });

  assert.equal(valid.organizationName, 'PGCB (Power Grid Company of Bangladesh)');
  assert.equal(valid.bodyType, AutonomousBodyType.POWER_UTILITY);
  assert.equal(valid.examAuthority, AutonomousExamAuthority.BUET);
  assert.equal(valid.nocRequired, true);
});

test('getAutonomousComplianceFlags highlights contractual tenure, BUET/IBA exam, CGPA/BAETE, NOC, and fee', () => {
  const flags = getAutonomousComplianceFlags({
    appointmentType: AutonomousAppointmentType.CONTRACTUAL_RENEWABLE,
    contractDurationRule: '3 years renewable up to age 60',
    examAuthority: AutonomousExamAuthority.IBA_DU,
    minCgpaRule: 'CGPA >= 3.00',
    degreeAccreditationRule: 'UGC-approved + BAETE',
    nocRequired: true,
    applicationFee: 'BDT 1,000',
  });

  assert.equal(flags.isContractual, true);
  assert.equal(flags.outsourcedExam, true);
  assert.equal(flags.strictCgpaOrAccreditation, true);
  assert.equal(flags.nocRequired, true);
  assert.equal(flags.reminders.length, 5);
});
