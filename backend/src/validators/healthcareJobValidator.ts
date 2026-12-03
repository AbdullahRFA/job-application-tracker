import {
  HealthcareHiringMode,
  HealthcareJobStatus,
  HealthcareLicenseBody,
  HealthcareSectorTrack,
} from '@prisma/client';
import { z } from 'zod';

const optionalUrlSchema = z
  .union([z.null(), z.literal(''), z.string().trim().url('Must be a valid URL (https://...)')])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

const optionalTextSchema = (maxLen: number) =>
  z
    .union([z.null(), z.literal(''), z.string().trim().max(maxLen)])
    .optional()
    .transform((val) => (val === '' || val === undefined ? null : val));

const optionalDateSchema = z
  .union([z.null(), z.literal(''), z.coerce.date()])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

export const createHealthcareJobSchema = z.object({
  organizationName: z.string().trim().min(1, 'Hospital or Pharma company name is required').max(200),
  postName: z.string().trim().min(1, 'Post / Designation name is required').max(200),
  sectorTrack: z.nativeEnum(HealthcareSectorTrack).default(HealthcareSectorTrack.PHARMA_PLANT_QA_QC),
  licenseBody: z.nativeEnum(HealthcareLicenseBody).default(HealthcareLicenseBody.NONE),
  licenseRegType: optionalTextSchema(200),
  degreeSubjectReq: optionalTextSchema(2000),
  postgradQualification: optionalTextSchema(300),
  cgpaOrAgeRule: optionalTextSchema(200),
  gmpAuditCompliance: optionalTextSchema(2000),
  postingLocationType: optionalTextSchema(160),
  workLocation: optionalTextSchema(200),
  transportProvided: z.boolean().default(false),
  shiftRosterRule: optionalTextSchema(200),
  motorcycleLicenseReq: z.boolean().default(false),
  hiringMode: z.nativeEnum(HealthcareHiringMode).default(HealthcareHiringMode.ONLINE_PORTAL),
  walkInDateTime: optionalDateSchema,
  walkInVenue: optionalTextSchema(250),
  trainingDurationRule: optionalTextSchema(300),
  salaryPackage: optionalTextSchema(160),
  requiredDocuments: optionalTextSchema(3000),
  portalUrl: optionalUrlSchema,
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  status: z.nativeEnum(HealthcareJobStatus).default(HealthcareJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateHealthcareJobSchema = createHealthcareJobSchema.partial();

export const listHealthcareJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(HealthcareJobStatus).optional(),
  sectorTrack: z.nativeEnum(HealthcareSectorTrack).optional(),
  licenseBody: z.nativeEnum(HealthcareLicenseBody).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'organizationName', 'postName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface HealthcareComplianceFlags {
  requiresStatutoryLicense: boolean;
  isWalkInInterview: boolean;
  requiresGmpCompliance: boolean;
  motorcycleLicenseReq: boolean;
  reminders: string[];
}

export function getHealthcareComplianceFlags(job: {
  licenseBody: HealthcareLicenseBody;
  licenseRegType: string | null;
  hiringMode: HealthcareHiringMode;
  walkInVenue: string | null;
  gmpAuditCompliance: string | null;
  motorcycleLicenseReq: boolean;
  shiftRosterRule: string | null;
  requiredDocuments: string | null;
}): HealthcareComplianceFlags {
  const reminders: string[] = [];
  const requiresStatutoryLicense = job.licenseBody !== HealthcareLicenseBody.NONE;
  const isWalkInInterview = job.hiringMode === HealthcareHiringMode.WALK_IN_INTERVIEW;
  const requiresGmpCompliance = Boolean(job.gmpAuditCompliance);

  if (requiresStatutoryLicense) {
    const labelMap: Record<HealthcareLicenseBody, string> = {
      NONE: '',
      BMDC: 'Active BMDC registration (Doctors)',
      BNMC: 'Active BNMC license (Nurses/Midwives)',
      PCB_GRADE_A: 'PCB Grade-A Pharmacist registration',
      STATE_MEDICAL_FACULTY: 'State Medical Faculty registration',
    };
    reminders.push(
      `${labelMap[job.licenseBody]}${job.licenseRegType ? ` — ${job.licenseRegType}` : ''}`
    );
  }
  if (isWalkInInterview) {
    reminders.push(
      `Walk-in interview${job.walkInVenue ? ` at ${job.walkInVenue}` : ''} — bring original certificates & NID`
    );
  }
  if (requiresGmpCompliance) {
    reminders.push(`Regulatory/GMP focus: ${job.gmpAuditCompliance}`);
  }
  if (job.motorcycleLicenseReq) {
    reminders.push('Motorcycle riding skill & valid driving license required for field visits');
  }
  if (job.shiftRosterRule) {
    reminders.push(`Shift/Roster duty: ${job.shiftRosterRule}`);
  }
  if (job.requiredDocuments && !isWalkInInterview) {
    reminders.push('Keep attested academic & council registration documents ready');
  }

  return {
    requiresStatutoryLicense,
    isWalkInInterview,
    requiresGmpCompliance,
    motorcycleLicenseReq: job.motorcycleLicenseReq,
    reminders,
  };
}
