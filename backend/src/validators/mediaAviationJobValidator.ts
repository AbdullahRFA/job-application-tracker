import {
  MediaAviationHiringMode,
  MediaAviationJobStatus,
  MediaAviationSector,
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

export const createMediaAviationJobSchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(1, 'Airline, Media House, or Hotel name is required')
    .max(200),
  postName: z.string().trim().min(1, 'Post / Designation name is required').max(200),
  sector: z.nativeEnum(MediaAviationSector).default(MediaAviationSector.AVIATION),
  departmentOrRoleTrack: optionalTextSchema(200),
  caabLicenseOrMedical: optionalTextSchema(300),
  physicalGroomingRule: optionalTextSchema(300),
  ageAndMaritalRule: optionalTextSchema(200),
  serviceBondRule: optionalTextSchema(200),
  portfolioOrShowreelReq: optionalTextSchema(2000),
  beatOrSoftwareSkills: optionalTextSchema(300),
  shiftRosterRule: optionalTextSchema(250),
  compensationBreakdown: optionalTextSchema(250),
  hiringMode: z
    .nativeEnum(MediaAviationHiringMode)
    .default(MediaAviationHiringMode.ONLINE_PORTAL),
  auditionOrWalkInDateTime: optionalDateSchema,
  auditionOrWalkInVenue: optionalTextSchema(250),
  workLocation: optionalTextSchema(200),
  portalUrl: optionalUrlSchema,
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  status: z.nativeEnum(MediaAviationJobStatus).default(MediaAviationJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateMediaAviationJobSchema = createMediaAviationJobSchema.partial();

export const listMediaAviationJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(MediaAviationJobStatus).optional(),
  sector: z.nativeEnum(MediaAviationSector).optional(),
  hiringMode: z.nativeEnum(MediaAviationHiringMode).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'organizationName', 'postName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface MediaAviationComplianceFlags {
  requiresCaabLicense: boolean;
  requiresPortfolioOrShowreel: boolean;
  isWalkInOrAudition: boolean;
  hasGroomingOrPhysicalRule: boolean;
  reminders: string[];
}

export function getMediaAviationComplianceFlags(job: {
  sector: MediaAviationSector;
  caabLicenseOrMedical: string | null;
  physicalGroomingRule: string | null;
  portfolioOrShowreelReq: string | null;
  hiringMode: MediaAviationHiringMode;
  auditionOrWalkInVenue: string | null;
  serviceBondRule: string | null;
  shiftRosterRule: string | null;
}): MediaAviationComplianceFlags {
  const reminders: string[] = [];
  const requiresCaabLicense = Boolean(job.caabLicenseOrMedical);
  const requiresPortfolioOrShowreel = Boolean(job.portfolioOrShowreelReq);
  const isWalkInOrAudition =
    job.hiringMode === MediaAviationHiringMode.WALK_IN_GROOMING_SCREENING ||
    job.hiringMode === MediaAviationHiringMode.AUDITION_OR_SCREEN_TEST;
  const hasGroomingOrPhysicalRule = Boolean(job.physicalGroomingRule);

  if (requiresCaabLicense) {
    reminders.push(`CAAB / Medical / Security: ${job.caabLicenseOrMedical}`);
  }
  if (hasGroomingOrPhysicalRule) {
    reminders.push(`Physical / Grooming standard: ${job.physicalGroomingRule}`);
  }
  if (requiresPortfolioOrShowreel) {
    reminders.push(`Portfolio / Showreel / Byline: ${job.portfolioOrShowreelReq}`);
  }
  if (isWalkInOrAudition) {
    reminders.push(
      `In-person ${job.hiringMode === MediaAviationHiringMode.AUDITION_OR_SCREEN_TEST ? 'Audition / Screen Test' : 'Walk-In Grooming Screening'}${job.auditionOrWalkInVenue ? ` at ${job.auditionOrWalkInVenue}` : ''}`
    );
  }
  if (job.serviceBondRule) {
    reminders.push(`Service bond / training commitment: ${job.serviceBondRule}`);
  }
  if (job.shiftRosterRule) {
    reminders.push(`Shift / Roster: ${job.shiftRosterRule}`);
  }

  return {
    requiresCaabLicense,
    requiresPortfolioOrShowreel,
    isWalkInOrAudition,
    hasGroomingOrPhysicalRule,
    reminders,
  };
}
