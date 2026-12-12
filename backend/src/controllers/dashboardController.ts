import { NextFunction, Request, Response } from 'express';
import { ApplicationStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { enrichApplication } from './applicationController';

export async function getDashboardSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const now = new Date();
    const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const apps = await prisma.application.findMany({
      where: { userId },
      orderBy: { deadline: 'asc' },
    });

    const counters = {
      total: apps.length,
      appliedOrInProgress: 0,
      interviewsScheduled: 0,
      offersReceived: 0,
      rejected: 0,
      withdrawn: 0,
      overdue: 0,
    };

    const statusCounts: Record<ApplicationStatus, number> = {
      NOT_APPLIED_YET: 0,
      APPLIED: 0,
      IN_PROGRESS: 0,
      PRELIMINARY_SCHEDULED: 0,
      WRITTEN_SCHEDULED: 0,
      INTERVIEW_SCHEDULED: 0,
      OFFER_RECEIVED: 0,
      REJECTED: 0,
      WITHDRAWN: 0,
    };

    const scheduledStatuses = new Set<ApplicationStatus>([
      ApplicationStatus.PRELIMINARY_SCHEDULED,
      ApplicationStatus.WRITTEN_SCHEDULED,
      ApplicationStatus.INTERVIEW_SCHEDULED,
    ]);

    const monthCounts = new Map<string, number>();

    for (const app of apps) {
      statusCounts[app.status]++;

      if (app.status === ApplicationStatus.APPLIED || app.status === ApplicationStatus.IN_PROGRESS) {
        counters.appliedOrInProgress++;
      } else if (scheduledStatuses.has(app.status)) {
        counters.interviewsScheduled++;
      } else if (app.status === ApplicationStatus.OFFER_RECEIVED) {
        counters.offersReceived++;
      } else if (app.status === ApplicationStatus.REJECTED) {
        counters.rejected++;
      } else if (app.status === ApplicationStatus.WITHDRAWN) {
        counters.withdrawn++;
      }

      const enriched = enrichApplication(app, now);
      if (enriched.isOverdue) {
        counters.overdue++;
      }

      const monthKey = app.createdAt.toISOString().slice(0, 7);
      monthCounts.set(monthKey, (monthCounts.get(monthKey) ?? 0) + 1);
    }

    const activeStatuses = new Set<ApplicationStatus>([
      ApplicationStatus.NOT_APPLIED_YET,
      ApplicationStatus.APPLIED,
      ApplicationStatus.IN_PROGRESS,
      ApplicationStatus.PRELIMINARY_SCHEDULED,
      ApplicationStatus.WRITTEN_SCHEDULED,
      ApplicationStatus.INTERVIEW_SCHEDULED,
    ]);

    const upcomingDeadlines7Days = apps
      .filter((a) => {
        if (!activeStatuses.has(a.status)) return false;
        const target =
          scheduledStatuses.has(a.status) && a.scheduledStageDate
            ? a.scheduledStageDate
            : a.deadline;
        return target.getTime() >= now.getTime() && target.getTime() <= in7Days.getTime();
      })
      .map((a) => enrichApplication(a, now));

    const upcomingNotApplied7Days = upcomingDeadlines7Days.filter(
      (a) => a.status === ApplicationStatus.NOT_APPLIED_YET
    );

    const upcomingScheduled7Days = upcomingDeadlines7Days
      .filter((a) => scheduledStatuses.has(a.status))
      .sort((a, b) => {
        const aTime = (a.scheduledStageDate ?? a.deadline).getTime();
        const bTime = (b.scheduledStageDate ?? b.deadline).getTime();
        return aTime - bTime;
      });

    const urgentReminders48Hours = upcomingDeadlines7Days.filter((a) => {
      const target =
        scheduledStatuses.has(a.status) && a.scheduledStageDate
          ? a.scheduledStageDate
          : a.deadline;
      return target.getTime() <= in48Hours.getTime();
    });

    const byStatus = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
    }));

    const byMonth = Array.from(monthCounts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, count }));

    res.status(200).json({
      success: true,
      data: {
        counters,
        upcomingDeadlines7Days,
        upcomingNotApplied7Days,
        upcomingScheduled7Days,
        urgentReminders48Hours,
        charts: {
          byStatus,
          byMonth,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
