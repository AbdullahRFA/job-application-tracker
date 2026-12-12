import { ApplicationStatus, CompanyTier } from '@prisma/client';
import { z } from 'zod';

const optionalUrlSchema = z
  .union([z.string().trim().url('Job post link must be a valid URL (e.g., https://...)'), z.literal(''), z.null()])
  .optional()
  .transform((val) => (val === '' ? null : val));

const optionalEmailSchema = z
  .union([z.string().trim().email('HR contact must be a valid email address'), z.literal(''), z.null()])
  .optional()
  .transform((val) => (val === '' ? null : val));

const optionalTextSchema = (maxLen: number) =>
  z
    .union([z.string().trim().max(maxLen), z.literal(''), z.null()])
    .optional()
    .transform((val) => (val === '' ? null : val));

const optionalDateSchema = z
  .union([z.null(), z.literal(''), z.coerce.date()])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

const optionalFlexibleSalarySchema = z
  .union([z.string().trim().max(120), z.number().finite(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined || val === null) return null;
    const str = String(val).trim();
    return str === '' ? null : str;
  });

export const createApplicationSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required').max(120),
  tier: z.nativeEnum(CompanyTier).default(CompanyTier.TIER_2),
  jobRole: z.string().trim().min(1, 'Job role is required').max(120),
  deadline: z.coerce.date({ error: 'Valid deadline date/time is required' }),
  status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.APPLIED),
  jobPostLink: optionalUrlSchema,
  hrContact: optionalEmailSchema,
  jobDescription: optionalTextSchema(10000),
  approxJoiningDate: optionalDateSchema,
  scheduledStageDate: optionalDateSchema,
  salaryRange: optionalFlexibleSalarySchema,
  feedback: optionalTextSchema(5000),
  action: optionalTextSchema(1000),
});

export const updateApplicationSchema = createApplicationSchema.partial();

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(ApplicationStatus).optional(),
  tier: z.nativeEnum(CompanyTier).optional(),
  overdue: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  sortBy: z
    .enum(['deadline', 'companyName', 'status', 'tier', 'updatedAt', 'createdAt'])
    .default('deadline'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
