import { SharePermission, ShareScope } from '@prisma/client';
import { z } from 'zod';

export const createShareSchema = z
  .object({
    title: z.string().trim().max(120).optional(),
    scope: z.nativeEnum(ShareScope).default(ShareScope.ALL),
    permission: z.nativeEnum(SharePermission).default(SharePermission.VIEW),
    applicationIds: z.array(z.string().uuid()).optional(),
  })
  .refine(
    (data) => data.scope !== ShareScope.SELECTED || (data.applicationIds && data.applicationIds.length > 0),
    {
      message: 'Select at least one application when sharing selected applications',
      path: ['applicationIds'],
    }
  );

export const updateShareSchema = z.object({
  title: z.string().trim().max(120).nullable().optional(),
  permission: z.nativeEnum(SharePermission).optional(),
  isActive: z.boolean().optional(),
  applicationIds: z.array(z.string().uuid()).optional(),
});
