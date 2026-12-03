import { NextFunction, Request, Response } from 'express';
import { Prisma, RmgJobApplication, RmgJobStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createRmgJobSchema,
  getRmgComplianceFlags,
  listRmgJobsQuerySchema,
  updateRmgJobSchema,
} from '../validators/rmgJobValidator';

const TERMINAL_STATUSES = new Set<RmgJobStatus>([
  RmgJobStatus.OFFER_RECEIVED,
  RmgJobStatus.REJECTED,
]);

export function enrichRmgJob(job: RmgJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getRmgComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listRmgJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listRmgJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.RmgJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.employerType) where.employerType = query.employerType;
    if (query.productCategory) where.productCategory = query.productCategory;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [RmgJobStatus.OFFER_RECEIVED, RmgJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { companyName: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { industrialZone: { contains: query.search, mode: 'insensitive' } },
        { buyerPortfolio: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.rmgJobApplication.count({ where }),
      prisma.rmgJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichRmgJob(item, now)),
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

export async function getRmgJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.rmgJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('RMG/Textile job record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { rmgJob: enrichRmgJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createRmgJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createRmgJobSchema.parse(req.body);

    const created = await prisma.rmgJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'RMG_JOB_CREATE',
      entity: 'RmgJobApplication',
      metadata: {
        id: created.id,
        companyName: created.companyName,
        postName: created.postName,
        employerType: created.employerType,
      },
    });

    res.status(201).json({
      success: true,
      message: 'RMG / Textile circular added',
      data: { rmgJob: enrichRmgJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateRmgJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.rmgJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('RMG/Textile job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateRmgJobSchema.parse(req.body);
    const updated = await prisma.rmgJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'RMG_JOB_UPDATE',
      entity: 'RmgJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'RMG / Textile circular updated',
      data: { rmgJob: enrichRmgJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteRmgJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.rmgJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('RMG/Textile job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.rmgJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'RMG / Textile record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportRmgJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.rmgJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'companyName',
      'postName',
      'employerType',
      'productCategory',
      'department',
      'buyerPortfolio',
      'industrialZone',
      'workweekRule',
      'salaryPackage',
      'status',
      'closingDate',
      'portalUrl',
    ];

    const rows = items.map((j) => [
      j.companyName,
      j.postName,
      j.employerType,
      j.productCategory,
      j.department,
      j.buyerPortfolio ?? '',
      j.industrialZone ?? '',
      j.workweekRule ?? '',
      j.salaryPackage ?? '',
      j.status,
      j.closingDate,
      j.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rmg-textile-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importRmgJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No RMG/Textile job rows found to import', 400);
    }

    const validRecords: Prisma.RmgJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        companyName: raw.companyName ?? raw['Company'] ?? raw.company,
        postName: raw.postName ?? raw['Post Name'] ?? raw.post,
        employerType: raw.employerType ?? raw['Employer Type'] ?? 'COMPOSITE_FACTORY',
        productCategory: raw.productCategory ?? raw['Product Category'] ?? 'KNITWEAR',
        department: raw.department ?? raw['Department'] ?? 'MERCHANDISING',
        buyerPortfolio: raw.buyerPortfolio ?? raw['Buyer Portfolio'] ?? null,
        industrialZone: raw.industrialZone ?? raw['Industrial Zone'] ?? null,
        workweekRule: raw.workweekRule ?? raw['Workweek'] ?? null,
        salaryPackage: raw.salaryPackage ?? raw['Salary'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalUrl: raw.portalUrl ?? raw['Portal URL'] ?? null,
      };

      const parsed = createRmgJobSchema.safeParse(normalized);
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
      const result = await prisma.rmgJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'RMG_JOB_IMPORT',
      entity: 'RmgJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} RMG/Textile circular(s)`,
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
