import {
  RmgDepartment,
  RmgEmployerType,
  RmgJobStatus,
  RmgProductCategory,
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

export const createRmgJobSchema = z.object({
  companyName: z.string().trim().min(1, 'Factory, Buying House, or Mill name is required').max(200),
  postName: z.string().trim().min(1, 'Post / Designation name is required').max(200),
  employerType: z.nativeEnum(RmgEmployerType).default(RmgEmployerType.COMPOSITE_FACTORY),
  productCategory: z.nativeEnum(RmgProductCategory).default(RmgProductCategory.KNITWEAR),
  department: z.nativeEnum(RmgDepartment).default(RmgDepartment.MERCHANDISING),
  buyerPortfolio: optionalTextSchema(300),
  technicalSkills: optionalTextSchema(2000),
  auditStandards: optionalTextSchema(2000),
  degreeAlignment: optionalTextSchema(300),
  ageOrBondRule: optionalTextSchema(200),
  industrialZone: optionalTextSchema(200),
  workweekRule: optionalTextSchema(160),
  transportOrFoodFacility: z.boolean().default(false),
  shiftOrPeakHours: optionalTextSchema(200),
  salaryPackage: optionalTextSchema(160),
  portalUrl: optionalUrlSchema,
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  status: z.nativeEnum(RmgJobStatus).default(RmgJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateRmgJobSchema = createRmgJobSchema.partial();

export const listRmgJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(RmgJobStatus).optional(),
  employerType: z.nativeEnum(RmgEmployerType).optional(),
  productCategory: z.nativeEnum(RmgProductCategory).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'companyName', 'postName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface RmgComplianceFlags {
  isFactoryFloorRole: boolean;
  isSixDayWorkweek: boolean;
  requiresBuyerExperience: boolean;
  requiresAuditStandards: boolean;
  reminders: string[];
}

export function getRmgComplianceFlags(job: {
  employerType: RmgEmployerType;
  workweekRule: string | null;
  buyerPortfolio: string | null;
  auditStandards: string | null;
  industrialZone: string | null;
  transportOrFoodFacility: boolean;
  ageOrBondRule: string | null;
}): RmgComplianceFlags {
  const reminders: string[] = [];
  const isFactoryFloorRole =
    job.employerType === RmgEmployerType.COMPOSITE_FACTORY ||
    job.employerType === RmgEmployerType.TEXTILE_MILL;
  const isSixDayWorkweek = Boolean(
    (job.workweekRule && /6\s*day|sat/i.test(job.workweekRule)) ||
      (isFactoryFloorRole && !job.workweekRule)
  );
  const requiresBuyerExperience = Boolean(job.buyerPortfolio);
  const requiresAuditStandards = Boolean(job.auditStandards);

  if (isFactoryFloorRole) {
    reminders.push(
      `Factory / Mill environment (${job.industrialZone || 'Industrial Zone'}) — verify commute${job.transportOrFoodFacility ? ' (staff transport/food provided)' : ' (check staff bus availability)'}`
    );
  }
  if (isSixDayWorkweek) {
    reminders.push(
      `Workweek: ${job.workweekRule || 'Typically 6 days (Saturday–Thursday) with shipment peak hours'}`
    );
  }
  if (requiresBuyerExperience) {
    reminders.push(`Buyer portfolio required: ${job.buyerPortfolio}`);
  }
  if (requiresAuditStandards) {
    reminders.push(`Compliance / Audit standards: ${job.auditStandards}`);
  }
  if (job.ageOrBondRule) {
    reminders.push(`Age / Service Bond rule: ${job.ageOrBondRule}`);
  }

  return {
    isFactoryFloorRole,
    isSixDayWorkweek,
    requiresBuyerExperience,
    requiresAuditStandards,
    reminders,
  };
}
