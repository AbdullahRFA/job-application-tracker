import { RoleName, ShareCategory, UserStatus } from '@prisma/client';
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

export const updateUserTrackersSchema = z.object({
  enabledTrackers: z
    .array(z.nativeEnum(ShareCategory))
    .min(1, 'At least one tracker must be enabled'),
});

export const adminSharesQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.nativeEnum(ShareCategory).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const visitorAnalyticsQuerySchema = z.object({
  range: z
    .enum(['all_time', 'current_month', 'last_month', 'last_6_months', 'last_1_year', 'custom'])
    .default('all_time'),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
});

export const adminToggleShareSchema = z.object({
  isActive: z.boolean(),
});

export const adminRecordsQuerySchema = z.object({
  category: z.nativeEnum(ShareCategory).default(ShareCategory.TECH),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
