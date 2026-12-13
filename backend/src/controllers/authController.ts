import { CookieOptions, NextFunction, Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { Prisma, UserStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { AppError } from '../utils/appError';
import {
  signAccessToken,
  signPurposeToken,
  signRefreshToken,
  verifyPurposeToken,
  verifyRefreshToken,
} from '../utils/jwt';
import { getSystemSettings } from '../services/settingsService';
import { logActivity } from '../services/activityService';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/emailService';
import { verifyGoogleCredential } from '../services/googleAuthService';
import {
  emailOnlySchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  uploadAvatarSchema,
  verifyEmailSchema,
} from '../validators/authValidator';
import { uploadAvatarToSupabase } from '../services/storageService';

const USER_PROFILE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  isEmailVerified: true,
  emailRemindersOptIn: true,
  reminderLeadMinutes: true,
  aiOptIn: true,
  avatarUrl: true,
  headline: true,
  bio: true,
  phone: true,
  skills: true,
  linkedinUrl: true,
  githubUrl: true,
  portfolioUrl: true,
  experienceSummary: true,
  locationName: true,
  locationLat: true,
  locationLng: true,
  enabledTrackers: true,
  createdAt: true,
  lastLoginAt: true,
} as const;

const GOOGLE_LOGIN_USER_SELECT = {
  ...USER_PROFILE_SELECT,
  deletedAt: true,
} as const;

function getCookieOptions(maxAgeMs: number): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: maxAgeMs,
    path: '/',
  };
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(parsed.password, env.BCRYPT_ROUNDS);
    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        ...(parsed.enabledTrackers
          ? { enabledTrackers: Array.from(new Set(parsed.enabledTrackers)) }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isEmailVerified: true,
        enabledTrackers: true,
        createdAt: true,
      },
    });

    const verifyToken = signPurposeToken(user.id, user.email, 'email-verify', '24h');
    const emailResult = await sendVerificationEmail(user.email, verifyToken);

    await logActivity({
      userId: user.id,
      actionType: 'REGISTER',
      entity: 'Auth',
      ipAddress: getClientIp(req),
      metadata: { email: user.email },
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please verify your email address before logging in.',
      data: {
        user,
        ...(emailResult.previewUrl ? { verificationPreviewUrl: emailResult.previewUrl, verificationToken: verifyToken } : {}),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const tokenInput = typeof req.query.token === 'string' ? req.query.token : req.body?.token;
    const { token } = verifyEmailSchema.parse({ token: tokenInput });

    let decoded;
    try {
      decoded = verifyPurposeToken(token, 'email-verify');
    } catch {
      throw new AppError('Invalid or expired verification token', 400);
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user || user.deletedAt !== null) {
      throw new AppError('User account not found', 404);
    }

    if (!user.isEmailVerified) {
      await prisma.user.update({
        where: { id: user.id },
        data: { isEmailVerified: true },
      });

      await logActivity({
        userId: user.id,
        actionType: 'EMAIL_VERIFIED',
        entity: 'Auth',
        ipAddress: getClientIp(req),
      });
    }

    res.status(200).json({
      success: true,
      message: 'Email verified successfully. You can now log in.',
    });
  } catch (err) {
    next(err);
  }
}

export async function resendVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email } = emailOnlySchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    if (user && !user.isEmailVerified && user.deletedAt === null) {
      const verifyToken = signPurposeToken(user.id, user.email, 'email-verify', '24h');
      const emailResult = await sendVerificationEmail(user.email, verifyToken);
      res.status(200).json({
        success: true,
        message: 'If your account exists and is unverified, a verification link has been sent.',
        ...(emailResult.previewUrl ? { data: { verificationPreviewUrl: emailResult.previewUrl, verificationToken: verifyToken } } : {}),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'If your account exists and is unverified, a verification link has been sent.',
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const settings = getSystemSettings();
    const ipAddress = getClientIp(req);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.deletedAt !== null) {
      throw new AppError('Invalid email or password', 401);
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new AppError('Your account has been suspended. Please contact an administrator.', 403);
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMinutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000);
      throw new AppError(
        `Account temporarily locked due to multiple failed login attempts. Try again in ${remainingMinutes} minute(s).`,
        423
      );
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= settings.maxFailedLoginAttempts;
      const lockedUntil = shouldLock
        ? new Date(Date.now() + settings.lockoutDurationMinutes * 60_000)
        : null;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil,
        },
      });

      await logActivity({
        userId: user.id,
        actionType: shouldLock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
        entity: 'Auth',
        ipAddress,
        metadata: { attempts: nextAttempts, lockedUntil },
      });

      if (shouldLock) {
        throw new AppError(
          `Account locked for ${settings.lockoutDurationMinutes} minutes due to repeated failed login attempts.`,
          423
        );
      }

      throw new AppError('Invalid email or password', 401);
    }

    if (settings.requireEmailVerification && !user.isEmailVerified) {
      throw new AppError('Please verify your email address before logging in.', 403, {
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      isEmailVerified: user.isEmailVerified,
    });
    const refreshToken = signRefreshToken(user.id);

    await logActivity({
      userId: user.id,
      actionType: 'LOGIN',
      entity: 'Auth',
      ipAddress,
    });

    res.cookie('accessToken', accessToken, getCookieOptions(2 * 60 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, getCookieOptions(30 * 24 * 60 * 60 * 1000));

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        refreshToken,
        sessionIdleTimeoutMinutes: settings.sessionIdleTimeoutMinutes,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          isEmailVerified: user.isEmailVerified,
          emailRemindersOptIn: user.emailRemindersOptIn,
          reminderLeadMinutes: user.reminderLeadMinutes,
          aiOptIn: user.aiOptIn,
          avatarUrl: user.avatarUrl,
          headline: user.headline,
          bio: user.bio,
          phone: user.phone,
          skills: user.skills,
          linkedinUrl: user.linkedinUrl,
          githubUrl: user.githubUrl,
          portfolioUrl: user.portfolioUrl,
          experienceSummary: user.experienceSummary,
          locationName: user.locationName,
          locationLat: user.locationLat,
          locationLng: user.locationLng,
          enabledTrackers: user.enabledTrackers,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function googleLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { credential } = googleLoginSchema.parse(req.body);
    const profile = await verifyGoogleCredential(credential);
    const now = new Date();
    let user = await prisma.user.findUnique({
      where: { email: profile.email },
      select: GOOGLE_LOGIN_USER_SELECT,
    });

    if (!user) {
      const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), env.BCRYPT_ROUNDS);
      try {
        user = await prisma.user.create({
          data: {
            name: profile.name,
            email: profile.email,
            passwordHash,
            isEmailVerified: true,
            ...(profile.picture ? { avatarUrl: profile.picture } : {}),
          },
          select: GOOGLE_LOGIN_USER_SELECT,
        });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
          throw error;
        }
        user = await prisma.user.findUnique({
          where: { email: profile.email },
          select: GOOGLE_LOGIN_USER_SELECT,
        });
        if (!user) throw error;
      }
    }

    if (user.deletedAt !== null) {
      throw new AppError('User account not found', 404);
    }
    if (user.status === UserStatus.SUSPENDED) {
      throw new AppError('Your account has been suspended. Please contact an administrator.', 403);
    }

    const authenticatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
      },
      select: USER_PROFILE_SELECT,
    });

    const settings = getSystemSettings();
    const accessToken = signAccessToken({
      sub: user.id,
      email: authenticatedUser.email,
      role: authenticatedUser.role,
      name: authenticatedUser.name,
      isEmailVerified: authenticatedUser.isEmailVerified,
    });
    const refreshToken = signRefreshToken(authenticatedUser.id);

    await logActivity({
      userId: authenticatedUser.id,
      actionType: 'LOGIN',
      entity: 'Auth',
      ipAddress: getClientIp(req),
      metadata: { provider: 'GOOGLE' },
    });

    res.cookie('accessToken', accessToken, getCookieOptions(2 * 60 * 60 * 1000));
    res.cookie('refreshToken', refreshToken, getCookieOptions(30 * 24 * 60 * 60 * 1000));
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        refreshToken,
        sessionIdleTimeoutMinutes: settings.sessionIdleTimeoutMinutes,
        user: authenticatedUser,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token =
      (req.cookies && typeof req.cookies.refreshToken === 'string' ? req.cookies.refreshToken : null) ||
      (typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : null);

    if (!token) {
      throw new AppError('Refresh token is required', 401);
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isEmailVerified: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt !== null || user.status === UserStatus.SUSPENDED) {
      throw new AppError('Account is inactive or suspended', 401);
    }

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      isEmailVerified: user.isEmailVerified,
    });

    const newRefreshToken = signRefreshToken(user.id);

    res.cookie('accessToken', accessToken, getCookieOptions(2 * 60 * 60 * 1000));
    res.cookie('refreshToken', newRefreshToken, getCookieOptions(30 * 24 * 60 * 60 * 1000));
    res.status(200).json({
      success: true,
      data: { accessToken, refreshToken: newRefreshToken },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.user) {
      await logActivity({
        userId: req.user.id,
        actionType: 'LOGOUT',
        entity: 'Auth',
        ipAddress: getClientIp(req),
      });
    }

    res.clearCookie('accessToken', { path: '/' });
    res.clearCookie('refreshToken', { path: '/' });

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email } = emailOnlySchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    let previewUrl: string | undefined;
    let resetToken: string | undefined;

    if (user && user.deletedAt === null) {
      resetToken = signPurposeToken(user.id, user.email, 'password-reset', '1h');
      const emailResult = await sendPasswordResetEmail(user.email, resetToken);
      previewUrl = emailResult.previewUrl;

      await logActivity({
        userId: user.id,
        actionType: 'PASSWORD_RESET_REQUESTED',
        entity: 'Auth',
        ipAddress: getClientIp(req),
      });
    }

    res.status(200).json({
      success: true,
      message: 'If an account exists with that email, a password reset link has been sent.',
      ...(previewUrl ? { data: { resetPreviewUrl: previewUrl, resetToken } } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);

    let decoded;
    try {
      decoded = verifyPurposeToken(token, 'password-reset');
    } catch {
      throw new AppError('Invalid or expired password reset token', 400);
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user || user.deletedAt !== null) {
      throw new AppError('User account not found', 404);
    }

    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    await logActivity({
      userId: user.id,
      actionType: 'PASSWORD_RESET',
      entity: 'Auth',
      ipAddress: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      message: 'Password reset successful. You can now log in with your new password.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: USER_PROFILE_SELECT,
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const settings = getSystemSettings();
    res.status(200).json({
      success: true,
      data: {
        user,
        sessionIdleTimeoutMinutes: settings.sessionIdleTimeoutMinutes,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const data = updateProfileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...data,
        ...(data.enabledTrackers
          ? { enabledTrackers: Array.from(new Set(data.enabledTrackers)) }
          : {}),
      },
      select: USER_PROFILE_SELECT,
    });

    await logActivity({
      userId: req.user.id,
      actionType: 'PROFILE_UPDATE',
      entity: 'User',
      ipAddress: getClientIp(req),
      metadata: { updatedFields: Object.keys(data) },
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadAvatar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const { imageBase64, mimeType } = uploadAvatarSchema.parse(req.body);
    const stripped = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const buffer = Buffer.from(stripped, 'base64');

    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      throw new AppError('Profile image must be between 1 byte and 2 MB', 400);
    }

    const avatarUrl = await uploadAvatarToSupabase(req.user.id, buffer, mimeType);

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { avatarUrl },
      select: USER_PROFILE_SELECT,
    });

    await logActivity({
      userId: req.user.id,
      actionType: 'AVATAR_UPDATE',
      entity: 'User',
      ipAddress: getClientIp(req),
    });

    res.status(200).json({
      success: true,
      message: 'Profile picture uploaded successfully',
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function exportPersonalData(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isEmailVerified: true,
        emailRemindersOptIn: true,
        reminderLeadMinutes: true,
        aiOptIn: true,
        createdAt: true,
        lastLoginAt: true,
        applications: true,
        activityLogs: {
          orderBy: { timestamp: 'desc' },
        },
      },
    });

    await logActivity({
      userId: req.user.id,
      actionType: 'DATA_EXPORT',
      entity: 'User',
      ipAddress: getClientIp(req),
    });

    res.setHeader('Content-Disposition', 'attachment; filename="my-job-tracker-data.json"');
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json({
      exportedAt: new Date().toISOString(),
      data: user,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        deletedAt: new Date(),
        status: UserStatus.SUSPENDED,
      },
    });

    await logActivity({
      userId: req.user.id,
      actionType: 'ACCOUNT_DELETE',
      entity: 'User',
      ipAddress: getClientIp(req),
    });

    res.clearCookie('accessToken', { path: '/' });
    res.clearCookie('refreshToken', { path: '/' });

    res.status(200).json({
      success: true,
      message: 'Your account has been scheduled for deletion and will be purged within 30 days.',
    });
  } catch (err) {
    next(err);
  }
}
