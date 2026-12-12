import { NextFunction, Request, Response } from 'express';
import { ApplicationStatus, RoleName } from '@prisma/client';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { AppError } from '../utils/appError';
import { verifyAccessToken } from '../utils/jwt';
import { dispatchDeadlineReminders } from '../services/reminderService';
import { sendDeadlineReminderEmail } from '../services/emailService';

function isAuthorizedCronOrAdmin(req: Request): boolean {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cronHeader = typeof req.headers['x-cron-secret'] === 'string' ? req.headers['x-cron-secret'] : null;

  if (env.CRON_SECRET && (bearer === env.CRON_SECRET || cronHeader === env.CRON_SECRET)) {
    return true;
  }

  const token = bearer || (req.cookies && typeof req.cookies.accessToken === 'string' ? req.cookies.accessToken : null);
  if (!token) return false;

  try {
    const decoded = verifyAccessToken(token);
    return decoded.role === RoleName.ADMIN || decoded.role === RoleName.SUPER_ADMIN;
  } catch {
    return false;
  }
}

export async function dispatchReminders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!isAuthorizedCronOrAdmin(req)) {
      throw new AppError('Unauthorized: valid CRON_SECRET or Admin token required', 401);
    }

    const summary = await dispatchDeadlineReminders();
    res.status(200).json({
      success: true,
      message: `Processed deadline reminders: notified ${summary.usersNotified} user(s).`,
      data: summary,
    });
  } catch (err) {
    next(err);
  }
}

export async function sendTestReminderForMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const userRecord = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { reminderLeadMinutes: true },
    });
    const leadMinutes = userRecord?.reminderLeadMinutes ?? env.REMINDER_WINDOW_HOURS * 60;

    const now = new Date();
    const windowEnd = new Date(now.getTime() + leadMinutes * 60_000);

    const upcoming = await prisma.application.findMany({
      where: {
        userId: req.user.id,
        status: {
          in: [
            ApplicationStatus.NOT_APPLIED_YET,
            ApplicationStatus.APPLIED,
            ApplicationStatus.IN_PROGRESS,
            ApplicationStatus.PRELIMINARY_SCHEDULED,
            ApplicationStatus.WRITTEN_SCHEDULED,
            ApplicationStatus.INTERVIEW_SCHEDULED,
          ],
        },
        deadline: { gte: now, lte: windowEnd },
      },
      orderBy: { deadline: 'asc' },
      select: {
        companyName: true,
        jobRole: true,
        deadline: true,
        action: true,
      },
    });

    const items =
      upcoming.length > 0
        ? upcoming
        : [
            {
              companyName: 'Sample Company',
              jobRole: 'Sample Role (No deadlines within your reminder window)',
              deadline: new Date(now.getTime() + Math.min(leadMinutes, 60) * 60_000),
              action: 'Add upcoming deadlines to receive real alerts',
            },
          ];

    const result = await sendDeadlineReminderEmail(req.user.email, req.user.name, items, leadMinutes);

    res.status(200).json({
      success: true,
      message: result.delivered
        ? `Test reminder email sent to ${req.user.email}.`
        : 'SMTP is not configured on the server; reminder was logged to server console.',
      data: { delivered: result.delivered, count: items.length },
    });
  } catch (err) {
    next(err);
  }
}
