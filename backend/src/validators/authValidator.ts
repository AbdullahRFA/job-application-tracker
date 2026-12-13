import { ShareCategory } from '@prisma/client';
import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: passwordSchema,
  enabledTrackers: z
    .array(z.nativeEnum(ShareCategory))
    .min(1, 'Select at least one tracker category')
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const googleLoginSchema = z.object({
  credential: z.string().min(1, 'Google credential is required').max(8192),
});

export const emailOnlySchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: passwordSchema,
});

const optionalProfileUrl = z
  .union([z.string().trim().url('Must be a valid URL (https://...)'), z.literal(''), z.null()])
  .optional()
  .transform((val) => (val === '' ? null : val));

const optionalProfileText = (maxLen: number) =>
  z
    .union([z.string().trim().max(maxLen), z.literal(''), z.null()])
    .optional()
    .transform((val) => (val === '' ? null : val));

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  emailRemindersOptIn: z.boolean().optional(),
  reminderLeadMinutes: z
    .number()
    .int()
    .min(1, 'Reminder lead time must be at least 1 minute')
    .max(43200, 'Reminder lead time cannot exceed 30 days (43,200 minutes)')
    .optional(),
  aiOptIn: z.boolean().optional(),
  headline: optionalProfileText(160),
  bio: optionalProfileText(3000),
  phone: optionalProfileText(40),
  skills: z.array(z.string().trim().min(1).max(50)).max(30).optional(),
  linkedinUrl: optionalProfileUrl,
  githubUrl: optionalProfileUrl,
  portfolioUrl: optionalProfileUrl,
  experienceSummary: optionalProfileText(4000),
  locationName: optionalProfileText(200),
  locationLat: z.number().min(-90).max(90).nullable().optional(),
  locationLng: z.number().min(-180).max(180).nullable().optional(),
  enabledTrackers: z
    .array(z.nativeEnum(ShareCategory))
    .min(1, 'Select at least one tracker category')
    .optional(),
});

export const uploadAvatarSchema = z.object({
  imageBase64: z.string().min(10, 'Image data is required'),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});
