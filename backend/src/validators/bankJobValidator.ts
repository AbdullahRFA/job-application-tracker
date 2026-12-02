import { BankCareerTrack, BankCategory, BankJobStatus } from '@prisma/client';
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

export const createBankJobSchema = z.object({
  bankName: z.string().trim().min(1, 'Bank name is required').max(200),
  bankCategory: z.nativeEnum(BankCategory).default(BankCategory.GOVT_BSC),
  postName: z.string().trim().min(1, 'Post name is required').max(200),
  careerTrack: z.nativeEnum(BankCareerTrack).default(BankCareerTrack.OFFICER_GENERAL),
  isPermanent: z.boolean().default(true),
  salaryOrGrade: optionalTextSchema(160),
  postingScope: optionalTextSchema(200),
  minDegreeAndSubject: optionalTextSchema(3000),
  minCgpaRules: optionalTextSchema(2000),
  thirdDivisionBan: z.boolean().default(true),
  resultCutoffDate: optionalDateSchema,
  ageLimit: optionalTextSchema(160),
  ageCutoffDate: optionalDateSchema,
  serviceBondDetails: optionalTextSchema(2000),
  portalUrl: optionalUrlSchema,
  bbJobId: optionalTextSchema(120),
  bbCvIdRequired: z.boolean().default(false),
  feeAmount: optionalTextSchema(120),
  paymentMethod: optionalTextSchema(160),
  admitCardWindow: optionalTextSchema(300),
  cleanCibRequired: z.boolean().default(true),
  extraRequirements: optionalTextSchema(3000),
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  status: z.nativeEnum(BankJobStatus).default(BankJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateBankJobSchema = createBankJobSchema.partial();

export const listBankJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(BankJobStatus).optional(),
  bankCategory: z.nativeEnum(BankCategory).optional(),
  careerTrack: z.nativeEnum(BankCareerTrack).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'bankName', 'postName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface BankComplianceFlags {
  isBbCentralized: boolean;
  thirdDivisionBan: boolean;
  hasServiceBond: boolean;
  cleanCibRequired: boolean;
  reminders: string[];
}

export function getBankComplianceFlags(job: {
  bankCategory: BankCategory;
  bbCvIdRequired: boolean;
  thirdDivisionBan: boolean;
  serviceBondDetails: string | null;
  cleanCibRequired: boolean;
  admitCardWindow: string | null;
}): BankComplianceFlags {
  const reminders: string[] = [];
  const isBbCentralized =
    job.bankCategory === BankCategory.GOVT_BSC ||
    job.bankCategory === BankCategory.SPECIALIZED_GOVT ||
    job.bbCvIdRequired;

  if (job.thirdDivisionBan) {
    reminders.push('Strict rule: No 3rd division/class (or GPA < 2.00/2.50) at any level');
  }
  if (isBbCentralized) {
    reminders.push('Update BB CV ID profile on erecruitment.bb.org.bd BEFORE applying (locked after submit)');
  }
  if (job.admitCardWindow) {
    reminders.push(`Admit card window: ${job.admitCardWindow}`);
  }
  const hasServiceBond = Boolean(job.serviceBondDetails && job.serviceBondDetails.trim().length > 0);
  if (hasServiceBond) {
    reminders.push(`Service bond: ${job.serviceBondDetails}`);
  }
  if (job.cleanCibRequired) {
    reminders.push('Clean Bangladesh Bank CIB report & police verification required before joining');
  }

  return {
    isBbCentralized,
    thirdDivisionBan: job.thirdDivisionBan,
    hasServiceBond,
    cleanCibRequired: job.cleanCibRequired,
    reminders,
  };
}
