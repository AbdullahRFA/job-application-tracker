import { NextFunction, Request, Response } from 'express';
import { DefenseJobApplication, DefenseJobStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createDefenseJobSchema,
  getDefenseComplianceFlags,
  listDefenseJobsQuerySchema,
  updateDefenseJobSchema,
} from '../validators/defenseJobValidator';

const TERMINAL_STATUSES = new Set<DefenseJobStatus>([
  DefenseJobStatus.SELECTED,
  DefenseJobStatus.REJECTED,
]);

export function enrichDefenseJob(job: DefenseJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getDefenseComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listDefenseJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listDefenseJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.DefenseJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.forceBranch) where.forceBranch = query.forceBranch;
    if (query.entryLevel) where.entryLevel = query.entryLevel;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [DefenseJobStatus.SELECTED, DefenseJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { forceName: { contains: query.search, mode: 'insensitive' } },
        { postOrCourseName: { contains: query.search, mode: 'insensitive' } },
        { permanentDistrict: { contains: query.search, mode: 'insensitive' } },
        { reportingVenue: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.defenseJobApplication.count({ where }),
      prisma.defenseJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichDefenseJob(item, now)),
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

export async function getDefenseJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.defenseJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('Defense/Uniformed service record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { defenseJob: enrichDefenseJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createDefenseJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createDefenseJobSchema.parse(req.body);

    const created = await prisma.defenseJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'DEFENSE_JOB_CREATE',
      entity: 'DefenseJobApplication',
      metadata: {
        id: created.id,
        forceName: created.forceName,
        postOrCourseName: created.postOrCourseName,
        forceBranch: created.forceBranch,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Defense / Law Enforcement circular added',
      data: { defenseJob: enrichDefenseJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateDefenseJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.defenseJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Defense/Uniformed service record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateDefenseJobSchema.parse(req.body);
    const updated = await prisma.defenseJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'DEFENSE_JOB_UPDATE',
      entity: 'DefenseJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'Defense / Law Enforcement circular updated',
      data: { defenseJob: enrichDefenseJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDefenseJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.defenseJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Defense/Uniformed service record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.defenseJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'Defense / Law Enforcement record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportDefenseJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.defenseJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'forceName',
      'forceBranch',
      'postOrCourseName',
      'entryLevel',
      'heightReq',
      'chestReq',
      'ageBracket',
      'maritalStatusRule',
      'permanentDistrict',
      'reportingVenue',
      'feeAmount',
      'status',
      'closingDate',
      'portalUrl',
    ];

    const rows = items.map((j) => [
      j.forceName,
      j.forceBranch,
      j.postOrCourseName,
      j.entryLevel,
      j.heightReq ?? '',
      j.chestReq ?? '',
      j.ageBracket ?? '',
      j.maritalStatusRule ?? '',
      j.permanentDistrict ?? '',
      j.reportingVenue ?? '',
      j.feeAmount ?? '',
      j.status,
      j.closingDate,
      j.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="defense-job-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importDefenseJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No defense/law enforcement job rows found to import', 400);
    }

    const validRecords: Prisma.DefenseJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        forceName: raw.forceName ?? raw['Force Name'] ?? raw.force,
        forceBranch: raw.forceBranch ?? raw['Force Branch'] ?? 'ARMY',
        postOrCourseName: raw.postOrCourseName ?? raw['Post / Course'] ?? raw.post,
        entryLevel: raw.entryLevel ?? raw['Entry Level'] ?? 'COMMISSIONED_OFFICER',
        heightReq: raw.heightReq ?? raw['Height'] ?? null,
        chestReq: raw.chestReq ?? raw['Chest'] ?? null,
        ageBracket: raw.ageBracket ?? raw['Age Bracket'] ?? null,
        maritalStatusRule: raw.maritalStatusRule ?? raw['Marital Status'] ?? null,
        permanentDistrict: raw.permanentDistrict ?? raw['District'] ?? null,
        reportingVenue: raw.reportingVenue ?? raw['Reporting Venue'] ?? null,
        feeAmount: raw.feeAmount ?? raw['Fee Amount'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalUrl: raw.portalUrl ?? raw['Portal URL'] ?? null,
      };

      const parsed = createDefenseJobSchema.safeParse(normalized);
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
      const result = await prisma.defenseJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'DEFENSE_JOB_IMPORT',
      entity: 'DefenseJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} defense/law enforcement circular(s)`,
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
