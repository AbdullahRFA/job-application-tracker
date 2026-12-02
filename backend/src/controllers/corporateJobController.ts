import { NextFunction, Request, Response } from 'express';
import { CorporateJobApplication, CorporateJobStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createCorporateJobSchema,
  getCorporateComplianceFlags,
  listCorporateJobsQuerySchema,
  updateCorporateJobSchema,
} from '../validators/corporateJobValidator';

const TERMINAL_STATUSES = new Set<CorporateJobStatus>([
  CorporateJobStatus.OFFER_RECEIVED,
  CorporateJobStatus.REJECTED,
]);

export function enrichCorporateJob(job: CorporateJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getCorporateComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listCorporateJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listCorporateJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.CorporateJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.companyType) where.companyType = query.companyType;
    if (query.roleTrack) where.roleTrack = query.roleTrack;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [CorporateJobStatus.OFFER_RECEIVED, CorporateJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { companyName: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { businessUnitSbu: { contains: query.search, mode: 'insensitive' } },
        { workLocation: { contains: query.search, mode: 'insensitive' } },
        { technicalTools: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.corporateJobApplication.count({ where }),
      prisma.corporateJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichCorporateJob(item, now)),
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

export async function getCorporateJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.corporateJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('Corporate/MNC job record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { corporateJob: enrichCorporateJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createCorporateJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createCorporateJobSchema.parse(req.body);

    const created = await prisma.corporateJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'CORP_JOB_CREATE',
      entity: 'CorporateJobApplication',
      metadata: {
        id: created.id,
        companyName: created.companyName,
        postName: created.postName,
        companyType: created.companyType,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Corporate/MNC job circular added',
      data: { corporateJob: enrichCorporateJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCorporateJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.corporateJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Corporate/MNC job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateCorporateJobSchema.parse(req.body);
    const updated = await prisma.corporateJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'CORP_JOB_UPDATE',
      entity: 'CorporateJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'Corporate/MNC job circular updated',
      data: { corporateJob: enrichCorporateJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteCorporateJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.corporateJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Corporate/MNC job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.corporateJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'Corporate/MNC job record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportCorporateJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.corporateJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'companyName',
      'companyType',
      'postName',
      'roleTrack',
      'businessUnitSbu',
      'workLocation',
      'workweekSchedule',
      'salaryPackage',
      'atsPortalType',
      'isThirdPartyPayroll',
      'status',
      'closingDate',
      'portalUrl',
    ];

    const rows = items.map((j) => [
      j.companyName,
      j.companyType,
      j.postName,
      j.roleTrack,
      j.businessUnitSbu ?? '',
      j.workLocation ?? '',
      j.workweekSchedule ?? '',
      j.salaryPackage ?? '',
      j.atsPortalType ?? '',
      j.isThirdPartyPayroll,
      j.status,
      j.closingDate,
      j.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="corporate-job-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importCorporateJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No corporate/MNC job rows found to import', 400);
    }

    const validRecords: Prisma.CorporateJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        companyName: raw.companyName ?? raw['Company Name'] ?? raw.company,
        companyType: raw.companyType ?? raw['Company Type'] ?? 'MNC',
        postName: raw.postName ?? raw['Post Name'] ?? raw.post,
        roleTrack: raw.roleTrack ?? raw['Role Track'] ?? 'FUNCTIONAL_EXECUTIVE',
        businessUnitSbu: raw.businessUnitSbu ?? raw['Business Unit'] ?? null,
        workLocation: raw.workLocation ?? raw['Work Location'] ?? null,
        workweekSchedule: raw.workweekSchedule ?? raw['Workweek'] ?? null,
        salaryPackage: raw.salaryPackage ?? raw['Salary Package'] ?? null,
        atsPortalType: raw.atsPortalType ?? raw['ATS Portal'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalUrl: raw.portalUrl ?? raw['Portal URL'] ?? null,
      };

      const parsed = createCorporateJobSchema.safeParse(normalized);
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
      const result = await prisma.corporateJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'CORP_JOB_IMPORT',
      entity: 'CorporateJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} corporate/MNC circular(s)`,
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
