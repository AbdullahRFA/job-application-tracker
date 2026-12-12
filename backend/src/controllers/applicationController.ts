import { NextFunction, Request, Response } from 'express';
import { Application, ApplicationStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '../validators/applicationValidator';

const TERMINAL_STATUSES = new Set<ApplicationStatus>([
  ApplicationStatus.OFFER_RECEIVED,
  ApplicationStatus.REJECTED,
  ApplicationStatus.WITHDRAWN,
]);

const SCHEDULED_STATUSES = new Set<ApplicationStatus>([
  ApplicationStatus.PRELIMINARY_SCHEDULED,
  ApplicationStatus.WRITTEN_SCHEDULED,
  ApplicationStatus.INTERVIEW_SCHEDULED,
]);

export function enrichApplication(app: Application, now = new Date()) {
  const targetDate =
    SCHEDULED_STATUSES.has(app.status) && app.scheduledStageDate
      ? app.scheduledStageDate
      : app.deadline;
  const isOverdue = !TERMINAL_STATUSES.has(app.status) && targetDate.getTime() < now.getTime();
  return {
    ...app,
    isOverdue,
    msRemaining: targetDate.getTime() - now.getTime(),
  };
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

export async function listApplications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listApplicationsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.ApplicationWhereInput = { userId };

    if (query.status) {
      where.status = query.status;
    }
    if (query.tier) {
      where.tier = query.tier;
    }
    if (query.search) {
      where.OR = [
        { companyName: { contains: query.search, mode: 'insensitive' } },
        { jobRole: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.overdue === true) {
      where.deadline = { lt: now };
      where.status = query.status
        ? query.status
        : { notIn: [ApplicationStatus.OFFER_RECEIVED, ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN] };
    } else if (query.overdue === false) {
      where.deadline = { gte: now };
    }

    const [total, items] = await Promise.all([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichApplication(item, now)),
        pagination: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createApplicationSchema.parse(req.body);

    const created = await prisma.application.create({
      data: {
        userId,
        ...data,
      },
    });

    await logActivity({
      userId,
      actionType: 'APP_CREATE',
      entity: 'Application',
      ipAddress: getClientIp(req),
      metadata: {
        applicationId: created.id,
        companyName: created.companyName,
        jobRole: created.jobRole,
        status: created.status,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Application created successfully',
      data: { application: enrichApplication(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getApplicationById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.application.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Application not found', 404);
    }
    if (existing.userId !== userId) {
      throw new AppError('Forbidden: you do not have access to this application', 403);
    }

    res.status(200).json({
      success: true,
      data: { application: enrichApplication(existing) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const data = updateApplicationSchema.parse(req.body);

    const existing = await prisma.application.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Application not found', 404);
    }
    if (existing.userId !== userId) {
      throw new AppError('Forbidden: you do not have access to this application', 403);
    }

    const updated = await prisma.application.update({
      where: { id },
      data,
    });

    const statusChanged = data.status && data.status !== existing.status;
    await logActivity({
      userId,
      actionType: statusChanged ? 'APP_STATUS_CHANGE' : 'APP_UPDATE',
      entity: 'Application',
      ipAddress: getClientIp(req),
      metadata: {
        applicationId: updated.id,
        companyName: updated.companyName,
        ...(statusChanged ? { previousStatus: existing.status, newStatus: updated.status } : {}),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Application updated successfully',
      data: { application: enrichApplication(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.application.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Application not found', 404);
    }
    if (existing.userId !== userId) {
      throw new AppError('Forbidden: you do not have access to this application', 403);
    }

    await prisma.application.delete({ where: { id } });

    await logActivity({
      userId,
      actionType: 'APP_DELETE',
      entity: 'Application',
      ipAddress: getClientIp(req),
      metadata: {
        applicationId: existing.id,
        companyName: existing.companyName,
        jobRole: existing.jobRole,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Application deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function exportApplicationsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const apps = await prisma.application.findMany({
      where: { userId },
      orderBy: { deadline: 'asc' },
    });

    const headers = [
      'companyName',
      'tier',
      'jobRole',
      'deadline',
      'status',
      'jobPostLink',
      'hrContact',
      'jobDescription',
      'approxJoiningDate',
      'salaryRange',
      'feedback',
      'action',
      'createdAt',
      'updatedAt',
    ];

    const rows = apps.map((a) => [
      a.companyName,
      a.tier,
      a.jobRole,
      a.deadline,
      a.status,
      a.jobPostLink ?? '',
      a.hrContact ?? '',
      a.jobDescription ?? '',
      a.approxJoiningDate ?? '',
      a.salaryRange ?? '',
      a.feedback ?? '',
      a.action ?? '',
      a.createdAt,
      a.updatedAt,
    ]);

    const csv = toCsv(headers, rows);

    await logActivity({
      userId,
      actionType: 'APP_EXPORT',
      entity: 'Application',
      ipAddress: getClientIp(req),
      metadata: { count: apps.length },
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="job-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importApplicationsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No application rows found to import', 400);
    }

    const validRecords: Prisma.ApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        companyName: raw.companyName ?? raw['Company Name'] ?? raw.company,
        tier: raw.tier ?? raw.Tier ?? 'TIER_2',
        jobRole: raw.jobRole ?? raw['Job Role'] ?? raw.role,
        deadline: raw.deadline ?? raw.Deadline,
        status: raw.status ?? raw.Status ?? 'APPLIED',
        jobPostLink: raw.jobPostLink ?? raw['Job Post Link'] ?? null,
        hrContact: raw.hrContact ?? raw['HR Contact'] ?? null,
        jobDescription: raw.jobDescription ?? raw['Job Description'] ?? null,
        approxJoiningDate: raw.approxJoiningDate ?? raw['Approximate Joining Date'] ?? null,
        salaryRange: raw.salaryRange ?? raw['Actual / Expected Salary Range'] ?? raw['Salary Range'] ?? null,
        feedback: raw.feedback ?? raw.Feedback ?? null,
        action: raw.action ?? raw.Action ?? null,
      };

      const parsed = createApplicationSchema.safeParse(normalized);
      if (parsed.success) {
        validRecords.push({
          userId,
          ...parsed.data,
        });
      } else {
        rowErrors.push({
          row: idx + 1,
          errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        });
      }
    });

    if (validRecords.length === 0) {
      throw new AppError('All imported rows failed validation', 400, rowErrors);
    }

    const result = await prisma.application.createMany({
      data: validRecords,
    });

    await logActivity({
      userId,
      actionType: 'APP_IMPORT',
      entity: 'Application',
      ipAddress: getClientIp(req),
      metadata: { importedCount: result.count, failedCount: rowErrors.length },
    });

    res.status(201).json({
      success: true,
      message: `Imported ${result.count} application(s)`,
      data: {
        importedCount: result.count,
        failedCount: rowErrors.length,
        rowErrors,
      },
    });
  } catch (err) {
    next(err);
  }
}
