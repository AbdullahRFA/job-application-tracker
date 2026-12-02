import { NgoContractType, NgoJobStatus, NgoOrgType } from '@prisma/client';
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

export const createNgoJobSchema = z.object({
  organizationName: z.string().trim().min(1, 'Organization name is required').max(200),
  orgType: z.nativeEnum(NgoOrgType).default(NgoOrgType.INGO),
  postName: z.string().trim().min(1, 'Post name is required').max(200),
  contractType: z.nativeEnum(NgoContractType).default(NgoContractType.FIXED_TERM_PROJECT),
  contractDuration: optionalTextSchema(120),
  renewableOnFunding: z.boolean().default(true),
  projectName: optionalTextSchema(200),
  donorName: optionalTextSchema(200),
  dutyStation: optionalTextSchema(200),
  travelPercentage: optionalTextSchema(120),
  motorcycleLicenseRequired: z.boolean().default(false),
  thematicArea: optionalTextSchema(200),
  experienceYears: optionalTextSchema(120),
  languageAndDialect: optionalTextSchema(2000),
  digitalTools: optionalTextSchema(300),
  salaryOrBand: optionalTextSchema(160),
  benefitsSummary: optionalTextSchema(2000),
  nationalityRule: optionalTextSchema(160),
  isRollingBasis: z.boolean().default(false),
  applicationFormat: optionalTextSchema(200),
  safeguardingPseahRequired: z.boolean().default(true),
  diversityNote: optionalTextSchema(300),
  ageLimit: optionalTextSchema(120),
  portalOrEmail: optionalTextSchema(500),
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  status: z.nativeEnum(NgoJobStatus).default(NgoJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateNgoJobSchema = createNgoJobSchema.partial();

export const listNgoJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(NgoJobStatus).optional(),
  orgType: z.nativeEnum(NgoOrgType).optional(),
  contractType: z.nativeEnum(NgoContractType).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'organizationName', 'postName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface NgoComplianceFlags {
  isRollingBasis: boolean;
  isEmergencyResponse: boolean;
  motorcycleLicenseRequired: boolean;
  safeguardingPseahRequired: boolean;
  reminders: string[];
}

export function getNgoComplianceFlags(job: {
  isRollingBasis: boolean;
  contractType: NgoContractType;
  motorcycleLicenseRequired: boolean;
  safeguardingPseahRequired: boolean;
  applicationFormat: string | null;
}): NgoComplianceFlags {
  const reminders: string[] = [];
  const isEmergencyResponse = job.contractType === NgoContractType.EMERGENCY_RESPONSE;

  if (job.isRollingBasis) {
    reminders.push('Rolling basis recruitment: apply early — position may close before deadline');
  }
  if (isEmergencyResponse) {
    reminders.push('Emergency humanitarian response: fast-moving timeline & shorter contract');
  }
  if (job.motorcycleLicenseRequired) {
    reminders.push('Valid motorcycle riding skills & BRTA driving license required');
  }
  if (job.safeguardingPseahRequired) {
    reminders.push('PSEAH & Child Safeguarding declaration + reference checks required');
  }
  if (job.applicationFormat) {
    reminders.push(`Format: ${job.applicationFormat}`);
  }

  return {
    isRollingBasis: job.isRollingBasis,
    isEmergencyResponse,
    motorcycleLicenseRequired: job.motorcycleLicenseRequired,
    safeguardingPseahRequired: job.safeguardingPseahRequired,
    reminders,
  };
}
