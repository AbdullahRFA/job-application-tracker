import { z } from 'zod';

const skillItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']).optional(),
  status: z.enum(['DEMONSTRATED', 'LEARNING']).default('DEMONSTRATED'),
});

export const upsertCandidateProfileSchema = z.object({
  currentCountry: z.string().trim().max(100).nullable().optional(),
  workAuthorization: z.string().trim().max(160).nullable().optional(),
  educationSummary: z.string().trim().max(2000).nullable().optional(),
  experienceItems: z.array(z.string().trim().min(1).max(500)).max(30).optional(),
  projectItems: z.array(z.string().trim().min(1).max(500)).max(30).optional(),
  skillItems: z.array(skillItemSchema).max(100).optional(),
  certifications: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
  languages: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  preferredTitles: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  preferredLocations: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  preferredIndustries: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  employmentTypes: z.array(z.string().trim().min(1).max(80)).max(15).optional(),
  workMode: z.enum(['ANY', 'REMOTE', 'HYBRID', 'ONSITE']).default('ANY'),
  minSalary: z.number().nonnegative().nullable().optional(),
  maxSalary: z.number().nonnegative().nullable().optional(),
  experienceLevel: z.string().trim().max(60).nullable().optional(),
  yearsOfExperience: z.number().min(0).max(60).nullable().optional(),
  verifiedFields: z.record(z.string(), z.boolean()).optional(),
});

export const listDiscoveredJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  skill: z.string().trim().optional(),
  company: z.string().trim().optional(),
  location: z.string().trim().optional(),
  industry: z.string().trim().optional(),
  employmentType: z.string().trim().optional(),
  experienceLevel: z.string().trim().optional(),
  workMode: z.string().trim().optional(),
  sourceName: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});

export const syncJobsBodySchema = z.object({
  sources: z.array(z.string().trim().min(1)).optional(),
  limitPerSource: z.number().int().min(5).max(50).default(25),
});

export const calculateMatchesSchema = z.object({
  cvId: z.string().uuid().optional(),
  weights: z
    .object({
      skill: z.number().min(0).max(1),
      relevance: z.number().min(0).max(1),
      experience: z.number().min(0).max(1),
    })
    .optional(),
});

export const saveJobSchema = z.object({
  jobId: z.string().uuid(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

export const createAppFromSavedJobSchema = z.object({
  companyName: z.string().trim().min(1).max(120),
  jobRole: z.string().trim().min(1).max(120),
  deadline: z.coerce.date(),
  status: z
    .enum([
      'NOT_APPLIED_YET',
      'APPLIED',
      'IN_PROGRESS',
      'PRELIMINARY_SCHEDULED',
      'WRITTEN_SCHEDULED',
      'INTERVIEW_SCHEDULED',
    ])
    .default('NOT_APPLIED_YET'),
  jobPostLink: z.string().trim().url().nullable().optional(),
  jobDescription: z.string().trim().max(10000).nullable().optional(),
  salaryRange: z.string().trim().max(120).nullable().optional(),
  action: z.string().trim().max(1000).nullable().optional(),
});

export const generateCoverLetterSchema = z.object({
  jobId: z.string().uuid(),
  cvId: z.string().uuid().optional(),
});

export const updateCoverLetterSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().trim().min(10).max(15000).optional(),
  status: z.enum(['DRAFT', 'APPROVED', 'ARCHIVED']).optional(),
});

export const analyzeCircularSchema = z.object({
  rawText: z.string().trim().min(15, 'Circular text must be at least 15 characters').max(30000),
  sourceUrl: z
    .union([z.string().trim().url(), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v === '' || v === undefined ? null : v)),
});

export const confirmCircularDeadlineSchema = z.object({
  deadline: z.coerce.date(),
  organization: z.string().trim().min(1).max(200).optional(),
  position: z.string().trim().min(1).max(200).optional(),
  suggestedTracker: z.string().trim().min(1).max(40).optional(),
});
