import {
  ResearchAppStatus,
  ResearchFundingType,
  ResearchOutreachStatus,
  ResearchTrack,
} from '@prisma/client';
import { z } from 'zod';

const optionalUrlSchema = z
  .union([z.null(), z.literal(''), z.string().trim().url('Must be a valid URL (https://...)')])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

const optionalEmailSchema = z
  .union([z.null(), z.literal(''), z.string().trim().email('Must be a valid email address')])
  .optional()
  .transform((val) => (val === '' || val === undefined ? null : val));

const optionalTextSchema = (maxLen: number) =>
  z
    .union([z.null(), z.literal(''), z.string().trim().max(maxLen)])
    .optional()
    .transform((val) => (val === '' || val === undefined ? null : val));

export const createResearchAppSchema = z.object({
  institutionName: z
    .string()
    .trim()
    .min(1, 'University, Institute, or Lab name is required')
    .max(200),
  projectTitle: z
    .string()
    .trim()
    .min(1, 'Research topic, thesis title, or PhD track is required')
    .max(250),
  track: z.nativeEnum(ResearchTrack).default(ResearchTrack.PHD_APPLICATION),
  researchArea: optionalTextSchema(200),
  supervisorName: optionalTextSchema(160),
  supervisorEmail: optionalEmailSchema,
  outreachStatus: z
    .nativeEnum(ResearchOutreachStatus)
    .default(ResearchOutreachStatus.NOT_CONTACTED),
  fundingType: z
    .nativeEnum(ResearchFundingType)
    .default(ResearchFundingType.FULLY_FUNDED_GRA_TA),
  stipendOrGrant: optionalTextSchema(250),
  proposalOrSopStatus: optionalTextSchema(300),
  lorStatus: optionalTextSchema(300),
  testScoresReq: optionalTextSchema(250),
  methodologyOrTools: optionalTextSchema(1000),
  ethicsOrIrbReq: z.boolean().default(false),
  feeWaiverOrFee: optionalTextSchema(200),
  countryOrLocation: optionalTextSchema(160),
  portalUrl: optionalUrlSchema,
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid deadline date & time is required' }),
  status: z.nativeEnum(ResearchAppStatus).default(ResearchAppStatus.SHORTLISTED_EXPLORING),
  notes: optionalTextSchema(4000),
});

export const updateResearchAppSchema = createResearchAppSchema.partial();

export const listResearchAppsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(ResearchAppStatus).optional(),
  track: z.nativeEnum(ResearchTrack).optional(),
  fundingType: z.nativeEnum(ResearchFundingType).optional(),
  outreachStatus: z.nativeEnum(ResearchOutreachStatus).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'institutionName', 'projectTitle', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface ResearchComplianceFlags {
  needsSupervisorOutreach: boolean;
  isFundedTrack: boolean;
  requiresEthicsOrIrb: boolean;
  hasPendingSopOrLor: boolean;
  reminders: string[];
}

export function getResearchComplianceFlags(app: {
  track: ResearchTrack;
  supervisorName: string | null;
  outreachStatus: ResearchOutreachStatus;
  fundingType: ResearchFundingType;
  stipendOrGrant: string | null;
  proposalOrSopStatus: string | null;
  lorStatus: string | null;
  testScoresReq: string | null;
  ethicsOrIrbReq: boolean;
  feeWaiverOrFee: string | null;
}): ResearchComplianceFlags {
  const reminders: string[] = [];

  const needsSupervisorOutreach =
    app.outreachStatus === ResearchOutreachStatus.NOT_CONTACTED ||
    app.outreachStatus === ResearchOutreachStatus.EMAIL_SENT ||
    app.outreachStatus === ResearchOutreachStatus.FOLLOW_UP_SENT;

  const isFundedTrack = app.fundingType !== ResearchFundingType.SELF_FUNDED_OR_UNPAID;
  const requiresEthicsOrIrb = app.ethicsOrIrbReq;

  const sopText = (app.proposalOrSopStatus ?? '').toLowerCase();
  const lorText = (app.lorStatus ?? '').toLowerCase();
  const hasPendingSopOrLor =
    sopText.includes('draft') ||
    sopText.includes('pending') ||
    sopText.includes('not') ||
    lorText.includes('pending') ||
    lorText.includes('not') ||
    /\b0\/\d|\b1\/\d|\b2\/3/.test(lorText);

  if (app.outreachStatus === ResearchOutreachStatus.NOT_CONTACTED) {
    reminders.push(
      app.supervisorName
        ? `Cold email / outreach not sent yet to ${app.supervisorName}.`
        : 'Identify & contact a potential supervisor / PI (attach CV + 2–3 paper notes).'
    );
  } else if (
    app.outreachStatus === ResearchOutreachStatus.EMAIL_SENT ||
    app.outreachStatus === ResearchOutreachStatus.FOLLOW_UP_SENT
  ) {
    reminders.push(
      `Supervisor outreach (${app.outreachStatus.replaceAll('_', ' ')}) — track follow-up.`
    );
  }

  if (app.proposalOrSopStatus) {
    reminders.push(`Proposal / SOP: ${app.proposalOrSopStatus}`);
  }
  if (app.lorStatus) {
    reminders.push(`LORs: ${app.lorStatus}`);
  }
  if (app.testScoresReq) {
    reminders.push(`Test / Language Req: ${app.testScoresReq}`);
  }
  if (requiresEthicsOrIrb) {
    reminders.push('Ethics Board / IRB / Biosafety clearance required before data collection.');
  }
  if (app.feeWaiverOrFee) {
    reminders.push(`Application Fee / Waiver: ${app.feeWaiverOrFee}`);
  }

  return {
    needsSupervisorOutreach,
    isFundedTrack,
    requiresEthicsOrIrb,
    hasPendingSopOrLor,
    reminders,
  };
}
