import { CorporateCompanyType, CorporateJobStatus, CorporateRoleTrack } from '@prisma/client';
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

export const createCorporateJobSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required').max(200),
  companyType: z.nativeEnum(CorporateCompanyType).default(CorporateCompanyType.MNC),
  postName: z.string().trim().min(1, 'Post name is required').max(200),
  roleTrack: z.nativeEnum(CorporateRoleTrack).default(CorporateRoleTrack.FUNCTIONAL_EXECUTIVE),
  directEmployer: optionalTextSchema(200),
  isThirdPartyPayroll: z.boolean().default(false),
  businessUnitSbu: optionalTextSchema(200),
  workLocation: optionalTextSchema(200),
  workweekSchedule: optionalTextSchema(160),
  degreeAndCgpaReq: optionalTextSchema(2000),
  technicalTools: optionalTextSchema(300),
  ageAndExpWindow: optionalTextSchema(200),
  salaryPackage: optionalTextSchema(160),
  benefitsSummary: optionalTextSchema(2000),
  salesKpisAndProbation: optionalTextSchema(2000),
  serviceBondOrNotice: optionalTextSchema(200),
  atsPortalType: optionalTextSchema(160),
  assessmentStages: optionalTextSchema(2000),
  portalUrl: optionalUrlSchema,
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  status: z.nativeEnum(CorporateJobStatus).default(CorporateJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateCorporateJobSchema = createCorporateJobSchema.partial();

export const listCorporateJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(CorporateJobStatus).optional(),
  companyType: z.nativeEnum(CorporateCompanyType).optional(),
  roleTrack: z.nativeEnum(CorporateRoleTrack).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'companyName', 'postName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface CorporateComplianceFlags {
  isThirdPartyPayroll: boolean;
  isManagementTrainee: boolean;
  usesGlobalAts: boolean;
  hasServiceBond: boolean;
  reminders: string[];
}

export function getCorporateComplianceFlags(job: {
  companyType: CorporateCompanyType;
  roleTrack: CorporateRoleTrack;
  isThirdPartyPayroll: boolean;
  atsPortalType: string | null;
  serviceBondOrNotice: string | null;
}): CorporateComplianceFlags {
  const reminders: string[] = [];
  const isThirdPartyPayroll =
    job.isThirdPartyPayroll ||
    job.companyType === CorporateCompanyType.THIRD_PARTY_AGENCY ||
    job.roleTrack === CorporateRoleTrack.THIRD_PARTY_PAYROLL;
  const isManagementTrainee = job.roleTrack === CorporateRoleTrack.MANAGEMENT_TRAINEE;
  const usesGlobalAts =
    job.companyType === CorporateCompanyType.MNC ||
    Boolean(job.atsPortalType && /workday|taleo|successfactors/i.test(job.atsPortalType));
  const hasServiceBond = Boolean(job.serviceBondOrNotice && job.serviceBondOrNotice.trim().length > 0);

  if (isThirdPartyPayroll) {
    reminders.push('Third-party / agency payroll — verify direct employer & benefits');
  }
  if (isManagementTrainee) {
    reminders.push('MT program: strict 0–2 yr experience cap & multi-stage assessment center');
  }
  if (usesGlobalAts) {
    reminders.push('Global ATS portal: tailor CV keywords to match JD terms');
  }
  if (hasServiceBond) {
    reminders.push(`Bond / Notice: ${job.serviceBondOrNotice}`);
  }

  return {
    isThirdPartyPayroll,
    isManagementTrainee,
    usesGlobalAts,
    hasServiceBond,
    reminders,
  };
}
