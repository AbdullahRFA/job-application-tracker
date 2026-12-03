import {
  AutonomousAppointmentType,
  AutonomousBodyType,
  AutonomousExamAuthority,
  AutonomousJobStatus,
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

export const createAutonomousJobSchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(1, 'Organization / Utility name is required')
    .max(200),
  postName: z.string().trim().min(1, 'Post / Designation name is required').max(200),
  bodyType: z.nativeEnum(AutonomousBodyType).default(AutonomousBodyType.POWER_UTILITY),
  appointmentType: z
    .nativeEnum(AutonomousAppointmentType)
    .default(AutonomousAppointmentType.CONTRACTUAL_RENEWABLE),
  contractDurationRule: optionalTextSchema(250),
  payScaleType: optionalTextSchema(200),
  minCgpaRule: optionalTextSchema(250),
  degreeAccreditationRule: optionalTextSchema(2000),
  examAuthority: z.nativeEnum(AutonomousExamAuthority).default(AutonomousExamAuthority.BUET),
  examPattern: optionalTextSchema(300),
  applicationFee: optionalTextSchema(160),
  ageLimitRule: optionalTextSchema(200),
  districtQuotaRule: optionalTextSchema(200),
  nocRequired: z.boolean().default(true),
  portalUrl: optionalUrlSchema,
  circularUrl: optionalUrlSchema,
  closingDate: z.coerce.date({ error: 'Valid closing date & time is required' }),
  status: z.nativeEnum(AutonomousJobStatus).default(AutonomousJobStatus.NOT_APPLIED_YET),
  notes: optionalTextSchema(4000),
});

export const updateAutonomousJobSchema = createAutonomousJobSchema.partial();

export const listAutonomousJobsQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(AutonomousJobStatus).optional(),
  bodyType: z.nativeEnum(AutonomousBodyType).optional(),
  appointmentType: z.nativeEnum(AutonomousAppointmentType).optional(),
  overdueOnly: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['closingDate', 'organizationName', 'postName', 'status', 'updatedAt'])
    .default('closingDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface AutonomousComplianceFlags {
  isContractual: boolean;
  outsourcedExam: boolean;
  strictCgpaOrAccreditation: boolean;
  nocRequired: boolean;
  reminders: string[];
}

export function getAutonomousComplianceFlags(job: {
  appointmentType: AutonomousAppointmentType;
  contractDurationRule: string | null;
  examAuthority: AutonomousExamAuthority;
  minCgpaRule: string | null;
  degreeAccreditationRule: string | null;
  nocRequired: boolean;
  applicationFee: string | null;
}): AutonomousComplianceFlags {
  const reminders: string[] = [];
  const isContractual = job.appointmentType === AutonomousAppointmentType.CONTRACTUAL_RENEWABLE;
  const outsourcedExam =
    job.examAuthority === AutonomousExamAuthority.BUET ||
    job.examAuthority === AutonomousExamAuthority.IBA_DU ||
    job.examAuthority === AutonomousExamAuthority.MIST;
  const strictCgpaOrAccreditation = Boolean(job.minCgpaRule || job.degreeAccreditationRule);

  if (isContractual) {
    reminders.push(
      `Contractual appointment${job.contractDurationRule ? ` (${job.contractDurationRule})` : ' (typically 3–5 yrs renewable up to age 60)'}`
    );
  }
  if (outsourcedExam) {
    reminders.push(
      `Exam conducted by ${job.examAuthority.replaceAll('_', ' ')} — expect analytical & departmental written sections`
    );
  }
  if (strictCgpaOrAccreditation) {
    reminders.push(
      `Academic/Accreditation filter: ${[job.minCgpaRule, job.degreeAccreditationRule].filter(Boolean).join(' • ')}`
    );
  }
  if (job.nocRequired) {
    reminders.push('Apply through proper channel & bring official NOC if employed in Govt/Semi-Govt');
  }
  if (job.applicationFee) {
    reminders.push(`Higher utility fee (${job.applicationFee}) — verify payment deadline`);
  }

  return {
    isContractual,
    outsourcedExam,
    strictCgpaOrAccreditation,
    nocRequired: job.nocRequired,
    reminders,
  };
}
