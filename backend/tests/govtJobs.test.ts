import test from 'node:test';
import assert from 'node:assert/strict';
import { checkGovtCircularAuthenticity, createGovtJobSchema } from '../src/validators/govtJobValidator';

test('checkGovtCircularAuthenticity marks official .gov.bd / .teletalk.com.bd + memo as VERIFIED', () => {
  const verified = checkGovtCircularAuthenticity(
    'https://bpsc.teletalk.com.bd',
    'https://bpsc.gov.bd/circular.pdf',
    '80.00.0000.101.11.001.26-45'
  );
  assert.equal(verified.status, 'VERIFIED');
  assert.equal(verified.warnings.length, 0);

  const warning = checkGovtCircularAuthenticity(
    'https://fake-teletalk-portal.xyz/apply',
    null,
    '1234'
  );
  assert.equal(warning.status, 'WARNING');
  assert.ok(warning.warnings.some((w) => w.includes('.gov.bd')));
});

test('createGovtJobSchema validates Bangladesh govt job circular fields', () => {
  const parsed = createGovtJobSchema.safeParse({
    ministryOrDept: 'Ministry of Finance',
    postName: 'Assistant Programmer',
    grade: 'Grade 9',
    vacancies: 12,
    closingDate: '2026-12-30T17:00:00Z',
    portalUrl: 'https://mof.teletalk.com.bd',
    feeAmount: '223 BDT',
    memoNumber: '07.00.0000.083.11.002.26-10',
  });
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.vacancies, 12);
    assert.equal(parsed.data.feeAmount, '223 BDT');
  }
});
