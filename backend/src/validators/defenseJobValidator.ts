import { DefenseEntryLevel, DefenseForceBranch, DefenseJobStatus } from '@prisma/client';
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

export const createDefenseJobSchema = z.object({
  forceName: z.string().trim().min(1, 'Force / Organization name is required').max(200),
  forceBranch: z.nativeEnum(DefenseForceBranch).default(DefenseForceBranch.ARMY),
  postOrCourseName: z.string().trim().min(1, 'Post or Course name is required').max(200),
  entryLevel: z.nativeEnum(DefenseEntryLevel).default(DefenseEntryLevel.COMMISSIONED_OFFICER),
  heightReq: optionalTextSchema(160),
  chestReq: optionalTextSchema(160),
  weightBmiRule: optionalTextSchema(200),
  eyesightAndMedical: optionalTextSchema(2000),
  ageBracket: optionalTextSchema(160),
  ageCutoffDate: optionalDateSchema,
  maritalStatusRule: optionalTextSchema(160),
  citizenshipRule: optionalTextSchema(200),
  educationGpaReq: optionalTextSchema(2000),
  drivingLicenseRequired: z.boolean().default(false),
  permanentDistrict: optionalTextSchema(120),
  reportingDateTime: optionalDateSchema,
  reportingVenue: optionalTextSchema(250),
  selectionStages: optionalTextSchema(2000),
  feeAmount: optionalTextSchema(120),
  paymentMethod: optionalTextSchema(160),
  requiredDocuments: optionalTextSchema(3000),
  portalUrl: optionalUrlSchema,
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  status: z.nativeEnum(DefenseJobStatus).default(DefenseJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateDefenseJobSchema = createDefenseJobSchema.partial();

export const listDefenseJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(DefenseJobStatus).optional(),
  forceBranch: z.nativeEnum(DefenseForceBranch).optional(),
  entryLevel: z.nativeEnum(DefenseEntryLevel).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'forceName', 'postOrCourseName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface DefenseComplianceFlags {
  requiresIssb: boolean;
  requiresDistrictReporting: boolean;
  drivingLicenseRequired: boolean;
  strictUnmarried: boolean;
  reminders: string[];
}

export function getDefenseComplianceFlags(job: {
  entryLevel: DefenseEntryLevel;
  maritalStatusRule: string | null;
  drivingLicenseRequired: boolean;
  permanentDistrict: string | null;
  reportingVenue: string | null;
  requiredDocuments: string | null;
}): DefenseComplianceFlags {
  const reminders: string[] = [];
  const requiresIssb =
    job.entryLevel === DefenseEntryLevel.COMMISSIONED_OFFICER ||
    job.entryLevel === DefenseEntryLevel.SPECIAL_COMMISSION_DSSC;
  const requiresDistrictReporting = Boolean(job.permanentDistrict || job.reportingVenue);
  const strictUnmarried = Boolean(
    job.maritalStatusRule && /unmarried/i.test(job.maritalStatusRule)
  );

  if (requiresIssb) {
    reminders.push('4-day ISSB at Dhaka Cantonment + strict medical/eyesight fitness');
  }
  if (strictUnmarried) {
    reminders.push(`Marital rule: ${job.maritalStatusRule}`);
  }
  if (job.drivingLicenseRequired) {
    reminders.push('Valid motorcycle driving license required at application / physical test');
  }
  if (requiresDistrictReporting) {
    reminders.push(
      `Report to ${job.reportingVenue || 'designated ground'} under permanent district (${job.permanentDistrict || 'verify NID'})`
    );
  }
  if (job.requiredDocuments) {
    reminders.push('Carry ALL original certificates, character cert, NID & 6–10 photos on test day');
  }

  return {
    requiresIssb,
    requiresDistrictReporting,
    drivingLicenseRequired: job.drivingLicenseRequired,
    strictUnmarried,
    reminders,
  };
}
