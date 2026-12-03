import { NextFunction, Request, Response } from 'express';
import { AutonomousJobApplication, AutonomousJobStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createAutonomousJobSchema,
  getAutonomousComplianceFlags,
  listAutonomousJobsQuerySchema,
  updateAutonomousJobSchema,
} from '../validators/autonomousJobValidator';

const TERMINAL_STATUSES = new Set<AutonomousJobStatus>([
  AutonomousJobStatus.OFFER_JOINED,
  AutonomousJobStatus.REJECTED,
]);

export function enrichAutonomousJob(job: AutonomousJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getAutonomousComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listAutonomousJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listAutonomousJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.AutonomousJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.bodyType) where.bodyType = query.bodyType;
    if (query.appointmentType) where.appointmentType = query.appointmentType;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [AutonomousJobStatus.OFFER_JOINED, AutonomousJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { organizationName: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { payScaleType: { contains: query.search, mode: 'insensitive' } },
        { degreeAccreditationRule: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.autonomousJobApplication.count({ where }),
      prisma.autonomousJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichAutonomousJob(item, now)),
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

export async function getAutonomousJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.autonomousJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('Autonomous/Utility job record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { autonomousJob: enrichAutonomousJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createAutonomousJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createAutonomousJobSchema.parse(req.body);

    const created = await prisma.autonomousJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'AUTONOMOUS_JOB_CREATE',
      entity: 'AutonomousJobApplication',
      metadata: {
        id: created.id,
        organizationName: created.organizationName,
        postName: created.postName,
        bodyType: created.bodyType,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Autonomous / Utility circular added',
      data: { autonomousJob: enrichAutonomousJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAutonomousJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.autonomousJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Autonomous/Utility job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateAutonomousJobSchema.parse(req.body);
    const updated = await prisma.autonomousJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'AUTONOMOUS_JOB_UPDATE',
      entity: 'AutonomousJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'Autonomous / Utility circular updated',
      data: { autonomousJob: enrichAutonomousJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteAutonomousJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.autonomousJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Autonomous/Utility job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.autonomousJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'Autonomous / Utility record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportAutonomousJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.autonomousJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'organizationName',
      'postName',
      'bodyType',
      'appointmentType',
      'payScaleType',
      'minCgpaRule',
      'examAuthority',
      'applicationFee',
      'status',
      'closingDate',
      'portalUrl',
    ];

    const rows = items.map((j) => [
      j.organizationName,
      j.postName,
      j.bodyType,
      j.appointmentType,
      j.payScaleType ?? '',
      j.minCgpaRule ?? '',
      j.examAuthority,
      j.applicationFee ?? '',
      j.status,
      j.closingDate,
      j.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="autonomous-utility-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importAutonomousJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No autonomous/utility job rows found to import', 400);
    }

    const validRecords: Prisma.AutonomousJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        organizationName: raw.organizationName ?? raw['Organization'] ?? raw.company,
        postName: raw.postName ?? raw['Post Name'] ?? raw.post,
        bodyType: raw.bodyType ?? raw['Body Type'] ?? 'POWER_UTILITY',
        appointmentType: raw.appointmentType ?? raw['Appointment Type'] ?? 'CONTRACTUAL_RENEWABLE',
        payScaleType: raw.payScaleType ?? raw['Pay Scale'] ?? null,
        minCgpaRule: raw.minCgpaRule ?? raw['Min CGPA'] ?? null,
        examAuthority: raw.examAuthority ?? raw['Exam Authority'] ?? 'BUET',
        applicationFee: raw.applicationFee ?? raw['Fee'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalUrl: raw.portalUrl ?? raw['Portal URL'] ?? null,
      };

      const parsed = createAutonomousJobSchema.safeParse(normalized);
      if (!parsed.success) {
        rowErrors.push({
          row: idx + 1,
          errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        });
      } else {
        validRecords.push({ userId, ...parsed.data });
      }
    });

    let importedCount = 0;
    if (validRecords.length > 0) {
      const result = await prisma.autonomousJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'AUTONOMOUS_JOB_IMPORT',
      entity: 'AutonomousJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} autonomous/utility circular(s)`,
      data: {
        importedCount,
        skippedCount: rowErrors.length,
        errors: rowErrors,
      },
    });
  } catch (err) {
    next(err);
  }
}
