import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HealthcareHiringMode,
  HealthcareLicenseBody,
  HealthcareSectorTrack,
} from '@prisma/client';
import {
  createHealthcareJobSchema,
  getHealthcareComplianceFlags,
} from '../src/validators/healthcareJobValidator';

test('createHealthcareJobSchema validates Bangladesh Healthcare & Pharma job fields', () => {
  const valid = createHealthcareJobSchema.parse({
    organizationName: 'Square Pharmaceuticals PLC',
    postName: 'Executive, Quality Assurance',
    sectorTrack: HealthcareSectorTrack.PHARMA_PLANT_QA_QC,
    licenseBody: HealthcareLicenseBody.PCB_GRADE_A,
    licenseRegType: 'Active PCB Grade-A Pharmacist Registration mandatory',
    degreeSubjectReq: 'B.Pharm / M.Pharm from PCB-accredited university',
    gmpAuditCompliance: 'cGMP, ISO, HPLC/GC, USFDA/MHRA audit familiarity',
    postingLocationType: 'Manufacturing Plant',
    workLocation: 'Kaliakair, Gazipur',
    transportProvided: true,
    shiftRosterRule: 'Rotational Morning/Evening/Night shifts',
    hiringMode: HealthcareHiringMode.ONLINE_PORTAL,
    closingDate: '2026-12-28T17:00:00.000Z',
  });

  assert.equal(valid.organizationName, 'Square Pharmaceuticals PLC');
  assert.equal(valid.sectorTrack, HealthcareSectorTrack.PHARMA_PLANT_QA_QC);
  assert.equal(valid.licenseBody, HealthcareLicenseBody.PCB_GRADE_A);
  assert.equal(valid.transportProvided, true);
});

test('getHealthcareComplianceFlags highlights BMDC/PCB/BNMC license, walk-in, GMP, and motorcycle license', () => {
  const flags = getHealthcareComplianceFlags({
    licenseBody: HealthcareLicenseBody.BMDC,
    licenseRegType: 'Permanent BMDC required',
    hiringMode: HealthcareHiringMode.WALK_IN_INTERVIEW,
    walkInVenue: 'Mohakhali Head Office, Dhaka (9:00 AM - 11:00 AM)',
    gmpAuditCompliance: 'DGDA & cGMP compliance',
    motorcycleLicenseReq: true,
    shiftRosterRule: 'Emergency on-call roster',
    requiredDocuments: 'Original certificates, NID, BMDC copy',
  });

  assert.equal(flags.requiresStatutoryLicense, true);
  assert.equal(flags.isWalkInInterview, true);
  assert.equal(flags.requiresGmpCompliance, true);
  assert.equal(flags.motorcycleLicenseReq, true);
  assert.equal(flags.reminders.length, 5);
});
