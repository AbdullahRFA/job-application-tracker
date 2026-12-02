import { NextFunction, Request, Response } from 'express';
import { GovtJobApplication, GovtJobStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { toCsv } from '../utils/csv';
import {
  checkGovtCircularAuthenticity,
  createGovtJobSchema,
  listGovtJobsQuerySchema,
  updateGovtJobSchema,
} from '../validators/govtJobValidator';

const TERMINAL_STATUSES = new Set<GovtJobStatus>([GovtJobStatus.SELECTED, GovtJobStatus.REJECTED]);

export function enrichGovtJob(job: GovtJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const authenticity = checkGovtCircularAuthenticity(
    job.portalUrl,
    job.circularPdfUrl,
    job.memoNumber
  );
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    authenticity,
  };
}

export async function listGovtJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listGovtJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.GovtJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.grade) where.grade = { contains: query.grade, mode: 'insensitive' };
    if (query.search) {
      where.OR = [
        { ministryOrDept: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { memoNumber: { contains: query.search, mode: 'insensitive' } },
        { eligibleDistricts: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.govtJobApplication.count({ where }),
      prisma.govtJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichGovtJob(item, now)),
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

export async function getGovtJobSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const now = new Date();
    const apps = await prisma.govtJobApplication.findMany({ where: { userId } });

    const counters = {
      total: apps.length,
      notApplied: 0,
      feePending: 0,
      appliedPaid: 0,
      examsOrViva: 0,
      selected: 0,
      overdue: 0,
    };

    for (const app of apps) {
      if (app.status === GovtJobStatus.NOT_APPLIED_YET) counters.notApplied++;
      else if (app.status === GovtJobStatus.APPLIED_FEE_PENDING) counters.feePending++;
      else if (app.status === GovtJobStatus.APPLIED_PAID) counters.appliedPaid++;
      else if (
        app.status === GovtJobStatus.ADMIT_CARD_READY ||
        app.status === GovtJobStatus.WRITTEN_EXAM ||
        app.status === GovtJobStatus.VIVA_SCHEDULED
      ) {
        counters.examsOrViva++;
      } else if (app.status === GovtJobStatus.SELECTED) {
        counters.selected++;
      }

      if (enrichGovtJob(app, now).isOverdue) counters.overdue++;
    }

    res.status(200).json({ success: true, data: { counters } });
  } catch (err) {
    next(err);
  }
}

export async function createGovtJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createGovtJobSchema.parse(req.body);
    const created = await prisma.govtJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'GOVT_APP_CREATE',
      entity: 'GovtJobApplication',
      metadata: { id: created.id, ministryOrDept: created.ministryOrDept, postName: created.postName },
    });

    res.status(201).json({
      success: true,
      message: 'Government job circular added',
      data: { govtJob: enrichGovtJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getGovtJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const existing = await prisma.govtJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Government job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({ success: true, data: { govtJob: enrichGovtJob(existing) } });
  } catch (err) {
    next(err);
  }
}

export async function updateGovtJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const data = updateGovtJobSchema.parse(req.body);

    const existing = await prisma.govtJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Government job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const updated = await prisma.govtJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'GOVT_APP_UPDATE',
      entity: 'GovtJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'Government job circular updated',
      data: { govtJob: enrichGovtJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteGovtJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.govtJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Government job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.govtJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'Government job record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportGovtJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.govtJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'ministryOrDept',
      'postName',
      'grade',
      'vacancies',
      'status',
      'closingDate',
      'feeAmount',
      'paymentMethod',
      'feePaymentDeadline',
      'eligibleDistricts',
      'memoNumber',
      'portalUrl',
    ];

    const rows = items.map((j) => [
      j.ministryOrDept,
      j.postName,
      j.grade ?? '',
      j.vacancies ?? '',
      j.status,
      j.closingDate,
      j.feeAmount ?? '',
      j.paymentMethod ?? '',
      j.feePaymentDeadline ?? '',
      j.eligibleDistricts ?? '',
      j.memoNumber ?? '',
      j.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="govt-job-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}
