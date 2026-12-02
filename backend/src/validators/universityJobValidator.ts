import {
  UniversityJobStatus,
  UniversityPostType,
  UniversitySector,
  UniversitySubmissionMode,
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

const optionalIntSchema = z
  .union([z.null(), z.literal(''), z.coerce.number().int().min(1).max(100)])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

export const createUniversityJobSchema = z.object({
  universityName: z.string().trim().min(1, 'University name is required').max(200),
  sector: z.nativeEnum(UniversitySector).default(UniversitySector.PUBLIC),
  postName: z.string().trim().min(1, 'Post name is required').max(200),
  department: optionalTextSchema(200),
  faculty: optionalTextSchema(200),
  campusLocation: optionalTextSchema(200),
  postType: z.nativeEnum(UniversityPostType).default(UniversityPostType.PERMANENT),
  payScaleOrSalary: optionalTextSchema(160),
  degreeSubjectAlignment: optionalTextSchema(3000),
  minCgpaRules: optionalTextSchema(2000),
  thirdDivisionBan: z.boolean().default(true),
  publicationsReq: optionalTextSchema(3000),
  experienceReq: optionalTextSchema(3000),
  submissionMode: z
    .nativeEnum(UniversitySubmissionMode)
    .default(UniversitySubmissionMode.ONLINE_AND_HARDCOPY),
  hardcopySets: optionalIntSchema,
  prescribedFormRequired: z.boolean().default(false),
  prescribedFormUrl: optionalUrlSchema,
  enclosuresChecklist: optionalTextSchema(4000),
  nocRequired: z.boolean().default(false),
  portalOrEmail: optionalTextSchema(500),
  circularUrl: optionalUrlSchema,
  memoOrRefNumber: optionalTextSchema(120),
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  hardcopyDeadline: optionalDateSchema,
  feeAmount: optionalTextSchema(120),
  paymentMethod: optionalTextSchema(160),
  status: z.nativeEnum(UniversityJobStatus).default(UniversityJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateUniversityJobSchema = createUniversityJobSchema.partial();

export const listUniversityJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(UniversityJobStatus).optional(),
  sector: z.nativeEnum(UniversitySector).optional(),
  submissionMode: z.nativeEnum(UniversitySubmissionMode).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'universityName', 'postName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface UniversityComplianceFlags {
  requiresHardcopy: boolean;
  thirdDivisionBan: boolean;
  prescribedFormRequired: boolean;
  nocRequired: boolean;
  reminders: string[];
}

export function getUniversityComplianceFlags(job: {
  submissionMode: UniversitySubmissionMode;
  hardcopySets: number | null;
  thirdDivisionBan: boolean;
  prescribedFormRequired: boolean;
  prescribedFormUrl: string | null;
  nocRequired: boolean;
}): UniversityComplianceFlags {
  const reminders: string[] = [];
  const requiresHardcopy =
    job.submissionMode === UniversitySubmissionMode.HARDCOPY_ONLY ||
    job.submissionMode === UniversitySubmissionMode.ONLINE_AND_HARDCOPY;

  if (job.thirdDivisionBan) {
    reminders.push('Strict rule: No 3rd division/class at any stage (SSC/HSC/Honours/Master’s)');
  }
  if (requiresHardcopy) {
    reminders.push(
      job.hardcopySets
        ? `Submit ${job.hardcopySets} hardcopy set(s) by post or in person`
        : 'Hardcopy submission required — verify exact number of sets'
    );
  }
  if (job.prescribedFormRequired && !job.prescribedFormUrl) {
    reminders.push('University prescribed application form required (download from Registrar/website)');
  }
  if (job.nocRequired) {
    reminders.push('NOC required: apply through proper channel (যথাযথ কর্তৃপক্ষের মাধ্যমে)');
  }

  return {
    requiresHardcopy,
    thirdDivisionBan: job.thirdDivisionBan,
    prescribedFormRequired: job.prescribedFormRequired,
    nocRequired: job.nocRequired,
    reminders,
  };
}
