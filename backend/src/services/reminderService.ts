import { ApplicationStatus, UserStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { logActivity } from './activityService';
import { sendDeadlineReminderEmail } from './emailService';

const ACTIVE_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.NOT_APPLIED_YET,
  ApplicationStatus.APPLIED,
  ApplicationStatus.IN_PROGRESS,
  ApplicationStatus.PRELIMINARY_SCHEDULED,
  ApplicationStatus.WRITTEN_SCHEDULED,
  ApplicationStatus.INTERVIEW_SCHEDULED,
];

export interface DispatchSummary {
  usersNotified: number;
  applicationsIncluded: number;
  skippedAlreadyNotified: number;
  smtpConfigured: boolean;
}

export async function dispatchDeadlineReminders(): Promise<DispatchSummary> {
  const now = new Date();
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
      reminderLeadMinutes: true,
      applications: {
        where: {
          status: { in: ACTIVE_STATUSES },
          deadline: { gte: now },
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
    const leadMinutes = user.reminderLeadMinutes || env.REMINDER_WINDOW_HOURS * 60;
    const windowEnd = new Date(now.getTime() + leadMinutes * 60_000);

    const dueApps = user.applications.filter((app) => app.deadline.getTime() <= windowEnd.getTime());
    if (dueApps.length === 0) continue;

    // Deduplicate per application within the last 24h
    const recentLogs = await prisma.activityLog.findMany({
      where: {
        userId: user.id,
        actionType: 'DEADLINE_REMINDER_SENT',
        timestamp: { gte: dedupeSince },
      },
      select: { metadata: true },
    });

    const alreadyNotifiedAppIds = new Set<string>();
    for (const log of recentLogs) {
      const meta = log.metadata as { applicationIds?: unknown } | null;
      if (meta && Array.isArray(meta.applicationIds)) {
        for (const id of meta.applicationIds) {
          if (typeof id === 'string') alreadyNotifiedAppIds.add(id);
        }
      }
    }

    const pendingApps = dueApps.filter((app) => !alreadyNotifiedAppIds.has(app.id));
    if (pendingApps.length === 0) {
      skippedAlreadyNotified++;
      continue;
    }

    await sendDeadlineReminderEmail(user.email, user.name, pendingApps, leadMinutes);

    await logActivity({
      userId: user.id,
      actionType: 'DEADLINE_REMINDER_SENT',
      entity: 'Notification',
      metadata: {
        leadMinutes,
        count: pendingApps.length,
        applicationIds: pendingApps.map((a) => a.id),
      },
    });

    usersNotified++;
    applicationsIncluded += pendingApps.length;
  }

  return {
    usersNotified,
    applicationsIncluded,
    skippedAlreadyNotified,
    smtpConfigured: Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
  };
}
