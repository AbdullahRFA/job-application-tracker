import { ShareCategory, SharePermission, ShareScope } from '@prisma/client';
import { z } from 'zod';

export const createShareSchema = z
  .object({
    title: z.string().trim().max(120).optional(),
    category: z.nativeEnum(ShareCategory).default(ShareCategory.TECH),
    scope: z.nativeEnum(ShareScope).default(ShareScope.ALL),
    permission: z.nativeEnum(SharePermission).default(SharePermission.VIEW),
    applicationIds: z.array(z.string().uuid()).optional(),
    govtJobIds: z.array(z.string().uuid()).optional(),
    universityJobIds: z.array(z.string().uuid()).optional(),
    bankJobIds: z.array(z.string().uuid()).optional(),
    ngoJobIds: z.array(z.string().uuid()).optional(),
    corporateJobIds: z.array(z.string().uuid()).optional(),
    defenseJobIds: z.array(z.string().uuid()).optional(),
    healthcareJobIds: z.array(z.string().uuid()).optional(),
    rmgJobIds: z.array(z.string().uuid()).optional(),
    autonomousJobIds: z.array(z.string().uuid()).optional(),
    mediaAviationJobIds: z.array(z.string().uuid()).optional(),
    researchAppIds: z.array(z.string().uuid()).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.scope !== ShareScope.SELECTED) return;

    if (data.category === ShareCategory.GOVT) {
      if (!data.govtJobIds || data.govtJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one govt job circular when sharing selected circulars',
          path: ['govtJobIds'],
        });
      }
    } else if (data.category === ShareCategory.UNIVERSITY) {
      if (!data.universityJobIds || data.universityJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one university job circular when sharing selected circulars',
          path: ['universityJobIds'],
        });
      }
    } else if (data.category === ShareCategory.BANK) {
      if (!data.bankJobIds || data.bankJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one bank job circular when sharing selected circulars',
          path: ['bankJobIds'],
        });
      }
    } else if (data.category === ShareCategory.NGO) {
      if (!data.ngoJobIds || data.ngoJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one NGO/INGO job circular when sharing selected circulars',
          path: ['ngoJobIds'],
        });
      }
    } else if (data.category === ShareCategory.CORPORATE) {
      if (!data.corporateJobIds || data.corporateJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one corporate/MNC job circular when sharing selected circulars',
          path: ['corporateJobIds'],
        });
      }
    } else if (data.category === ShareCategory.DEFENSE) {
      if (!data.defenseJobIds || data.defenseJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one defense/law enforcement circular when sharing selected circulars',
          path: ['defenseJobIds'],
        });
      }
    } else if (data.category === ShareCategory.HEALTHCARE) {
      if (!data.healthcareJobIds || data.healthcareJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one healthcare/pharma circular when sharing selected circulars',
          path: ['healthcareJobIds'],
        });
      }
    } else if (data.category === ShareCategory.RMG) {
      if (!data.rmgJobIds || data.rmgJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one RMG/Textile circular when sharing selected circulars',
          path: ['rmgJobIds'],
        });
      }
    } else if (data.category === ShareCategory.AUTONOMOUS) {
      if (!data.autonomousJobIds || data.autonomousJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one autonomous/utility circular when sharing selected circulars',
          path: ['autonomousJobIds'],
        });
      }
    } else if (data.category === ShareCategory.MEDIA_AVIATION) {
      if (!data.mediaAviationJobIds || data.mediaAviationJobIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one media/aviation/hospitality circular when sharing selected circulars',
          path: ['mediaAviationJobIds'],
        });
      }
    } else if (data.category === ShareCategory.RESEARCH) {
      if (!data.researchAppIds || data.researchAppIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one research/thesis/PhD entry when sharing selected entries',
          path: ['researchAppIds'],
        });
      }
    } else if (!data.applicationIds || data.applicationIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select at least one application when sharing selected applications',
        path: ['applicationIds'],
      });
    }
  });

export const updateShareSchema = z.object({
  title: z.string().trim().max(120).nullable().optional(),
  permission: z.nativeEnum(SharePermission).optional(),
  isActive: z.boolean().optional(),
  applicationIds: z.array(z.string().uuid()).optional(),
  govtJobIds: z.array(z.string().uuid()).optional(),
  universityJobIds: z.array(z.string().uuid()).optional(),
  bankJobIds: z.array(z.string().uuid()).optional(),
  ngoJobIds: z.array(z.string().uuid()).optional(),
  corporateJobIds: z.array(z.string().uuid()).optional(),
  defenseJobIds: z.array(z.string().uuid()).optional(),
  healthcareJobIds: z.array(z.string().uuid()).optional(),
  rmgJobIds: z.array(z.string().uuid()).optional(),
  autonomousJobIds: z.array(z.string().uuid()).optional(),
  mediaAviationJobIds: z.array(z.string().uuid()).optional(),
  researchAppIds: z.array(z.string().uuid()).optional(),
});
