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
});
