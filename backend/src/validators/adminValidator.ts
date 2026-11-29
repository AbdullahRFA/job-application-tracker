import { RoleName, UserStatus } from '@prisma/client';
import { z } from 'zod';

export const listUsersQuerySchema = z.object({
  search: z.string().trim().optional(),
  role: z.nativeEnum(RoleName).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateUserStatusSchema = z.object({
  status: z.nativeEnum(UserStatus),
  reason: z.string().trim().max(500).optional(),
});

export const assignUserRoleSchema = z.object({
  role: z.nativeEnum(RoleName),
});

export const updateRolePermissionsSchema = z.object({
  permissions: z.array(z.string().trim().min(1)).min(1),
});

export const updateSystemSettingsSchema = z.object({
  maxFailedLoginAttempts: z.number().int().min(1).max(20).optional(),
  lockoutDurationMinutes: z.number().int().min(1).max(1440).optional(),
  sessionIdleTimeoutMinutes: z.number().int().min(5).max(1440).optional(),
  requireEmailVerification: z.boolean().optional(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
