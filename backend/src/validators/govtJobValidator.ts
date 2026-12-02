import { GovtApplicationMode, GovtJobStatus } from '@prisma/client';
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
  .union([z.null(), z.literal(''), z.coerce.number().int().min(1).max(1000000)])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

export const createGovtJobSchema = z.object({
  ministryOrDept: z.string().trim().min(1, 'Ministry or Department is required').max(200),
  postName: z.string().trim().min(1, 'Post Name is required').max(200),
  grade: optionalTextSchema(60),
  vacancies: optionalIntSchema,
  educationReq: optionalTextSchema(4000),
  experienceSkills: optionalTextSchema(3000),
  ageLimit: optionalTextSchema(160),
  ageCutoffDate: optionalDateSchema,
  eligibleDistricts: optionalTextSchema(2000),
  quotaRules: optionalTextSchema(2000),
  startDate: optionalDateSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  portalUrl: optionalUrlSchema,
  applicationMode: z.nativeEnum(GovtApplicationMode).default(GovtApplicationMode.ONLINE_TELETALK),
  feeAmount: optionalTextSchema(80),
  paymentMethod: optionalTextSchema(120),
  feePaymentDeadline: optionalDateSchema,
  docSpecs: optionalTextSchema(3000),
  memoNumber: optionalTextSchema(120),
  circularDate: optionalDateSchema,
  circularPdfUrl: optionalUrlSchema,
  status: z.nativeEnum(GovtJobStatus).default(GovtJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateGovtJobSchema = createGovtJobSchema.partial();

export const listGovtJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(GovtJobStatus).optional(),
  grade: z.string().trim().optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['closingDate', 'ministryOrDept', 'postName', 'status', 'updatedAt']).default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const OFFICIAL_DOMAIN_REGEX = /(^|\.)(gov\.bd|teletalk\.com\.bd)$/i;

export interface AuthenticityReport {
  status: 'VERIFIED' | 'UNVERIFIED' | 'WARNING';
  hasMemoNumber: boolean;
  isOfficialPortalDomain: boolean | null;
  warnings: string[];
}

export function checkGovtCircularAuthenticity(
  portalUrl: string | null,
  circularPdfUrl: string | null,
  memoNumber: string | null
): AuthenticityReport {
  const warnings: string[] = [];
  const hasMemoNumber = Boolean(memoNumber && memoNumber.trim().length > 0);
  if (!hasMemoNumber) {
    warnings.push('Missing official Memo Number (স্মারক নং)');
  }

  let isOfficialPortalDomain: boolean | null = null;
  const checkUrl = (urlStr: string, label: string): boolean => {
    try {
      const host = new URL(urlStr).hostname;
      const ok = OFFICIAL_DOMAIN_REGEX.test(host);
      if (!ok) {
        warnings.push(`${label} domain (${host}) does not end in .gov.bd or .teletalk.com.bd`);
      }
      return ok;
    } catch {
      warnings.push(`${label} is not a valid URL`);
      return false;
    }
  };

  if (portalUrl) {
    isOfficialPortalDomain = checkUrl(portalUrl, 'Portal');
  }
  if (circularPdfUrl) {
    checkUrl(circularPdfUrl, 'Circular PDF');
  }

  if (isOfficialPortalDomain === false || warnings.some((w) => w.includes('does not end in .gov.bd'))) {
    return { status: 'WARNING', hasMemoNumber, isOfficialPortalDomain, warnings };
  }
  if (hasMemoNumber && isOfficialPortalDomain === true) {
    return { status: 'VERIFIED', hasMemoNumber, isOfficialPortalDomain, warnings };
  }
  return { status: 'UNVERIFIED', hasMemoNumber, isOfficialPortalDomain, warnings };
}
