import { ApplicationStatus, UserStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { logActivity } from './activityService';
import { sendDeadlineReminderEmail } from './emailService';

const ACTIVE_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.APPLIED,
  ApplicationStatus.IN_PROGRESS,
  ApplicationStatus.INTERVIEW_SCHEDULED,
];

export interface DispatchSummary {
  usersNotified: number;
  applicationsIncluded: number;
  skippedAlreadyNotified: number;
  smtpConfigured: boolean;
}

export async function dispatchDeadlineReminders(
  windowHours = env.REMINDER_WINDOW_HOURS
): Promise<DispatchSummary> {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + windowHours * 60 * 60 * 1000);
  const dedupeSince = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const optedInUsers = await prisma.user.findMany({
    where: {
      deletedAt: null,
      status: UserStatus.ACTIVE,
      isEmailVerified: true,
      emailRemindersOptIn: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      applications: {
        where: {
          status: { in: ACTIVE_STATUSES },
          deadline: {
            gte: now,
            lte: windowEnd,
          },
        },
        orderBy: { deadline: 'asc' },
        select: {
          id: true,
          companyName: true,
          jobRole: true,
          deadline: true,
          action: true,
        },
      },
    },
  });

  let usersNotified = 0;
  let applicationsIncluded = 0;
  let skippedAlreadyNotified = 0;

  for (const user of optedInUsers) {
    if (user.applications.length === 0) continue;

    const recentReminder = await prisma.activityLog.findFirst({
      where: {
        userId: user.id,
        actionType: 'DEADLINE_REMINDER_SENT',
        timestamp: { gte: dedupeSince },
      },
      select: { id: true },
    });

    if (recentReminder) {
      skippedAlreadyNotified++;
      continue;
    }

    await sendDeadlineReminderEmail(user.email, user.name, user.applications);

    await logActivity({
      userId: user.id,
      actionType: 'DEADLINE_REMINDER_SENT',
      entity: 'Notification',
      metadata: {
        count: user.applications.length,
        applicationIds: user.applications.map((a) => a.id),
      },
    });

    usersNotified++;
    applicationsIncluded += user.applications.length;
  }

  return {
    usersNotified,
    applicationsIncluded,
    skippedAlreadyNotified,
    smtpConfigured: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
  };
}
