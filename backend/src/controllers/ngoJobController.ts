import { NextFunction, Request, Response } from 'express';
import { NgoJobApplication, NgoJobStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createNgoJobSchema,
  getNgoComplianceFlags,
  listNgoJobsQuerySchema,
  updateNgoJobSchema,
} from '../validators/ngoJobValidator';

const TERMINAL_STATUSES = new Set<NgoJobStatus>([NgoJobStatus.SELECTED, NgoJobStatus.REJECTED]);

export function enrichNgoJob(job: NgoJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getNgoComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listNgoJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listNgoJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.NgoJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.orgType) where.orgType = query.orgType;
    if (query.contractType) where.contractType = query.contractType;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [NgoJobStatus.SELECTED, NgoJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { organizationName: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { projectName: { contains: query.search, mode: 'insensitive' } },
        { donorName: { contains: query.search, mode: 'insensitive' } },
        { dutyStation: { contains: query.search, mode: 'insensitive' } },
        { thematicArea: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.ngoJobApplication.count({ where }),
      prisma.ngoJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichNgoJob(item, now)),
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

export async function getNgoJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.ngoJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('NGO/INGO job record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { ngoJob: enrichNgoJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createNgoJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createNgoJobSchema.parse(req.body);

    const created = await prisma.ngoJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'NGO_JOB_CREATE',
      entity: 'NgoJobApplication',
      metadata: {
        id: created.id,
        organizationName: created.organizationName,
        postName: created.postName,
        orgType: created.orgType,
      },
    });

    res.status(201).json({
      success: true,
      message: 'NGO/INGO job circular added',
      data: { ngoJob: enrichNgoJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateNgoJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.ngoJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('NGO/INGO job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateNgoJobSchema.parse(req.body);
    const updated = await prisma.ngoJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'NGO_JOB_UPDATE',
      entity: 'NgoJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'NGO/INGO job circular updated',
      data: { ngoJob: enrichNgoJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteNgoJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.ngoJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('NGO/INGO job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.ngoJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'NGO/INGO job record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportNgoJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.ngoJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'organizationName',
      'orgType',
      'postName',
      'contractType',
      'contractDuration',
      'projectName',
      'donorName',
      'dutyStation',
      'travelPercentage',
      'thematicArea',
      'salaryOrBand',
      'isRollingBasis',
      'applicationFormat',
      'status',
      'closingDate',
      'portalOrEmail',
    ];

    const rows = items.map((j) => [
      j.organizationName,
      j.orgType,
      j.postName,
      j.contractType,
      j.contractDuration ?? '',
      j.projectName ?? '',
      j.donorName ?? '',
      j.dutyStation ?? '',
      j.travelPercentage ?? '',
      j.thematicArea ?? '',
      j.salaryOrBand ?? '',
      j.isRollingBasis,
      j.applicationFormat ?? '',
      j.status,
      j.closingDate,
      j.portalOrEmail ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ngo-job-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importNgoJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No NGO/INGO job rows found to import', 400);
    }

    const validRecords: Prisma.NgoJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        organizationName: raw.organizationName ?? raw['Organization Name'] ?? raw.organization,
        orgType: raw.orgType ?? raw['Org Type'] ?? 'INGO',
        postName: raw.postName ?? raw['Post Name'] ?? raw.post,
        contractType: raw.contractType ?? raw['Contract Type'] ?? 'FIXED_TERM_PROJECT',
        contractDuration: raw.contractDuration ?? raw['Contract Duration'] ?? null,
        projectName: raw.projectName ?? raw['Project Name'] ?? null,
        donorName: raw.donorName ?? raw['Donor Name'] ?? null,
        dutyStation: raw.dutyStation ?? raw['Duty Station'] ?? null,
        travelPercentage: raw.travelPercentage ?? raw['Travel Percentage'] ?? null,
        thematicArea: raw.thematicArea ?? raw['Thematic Area'] ?? null,
        salaryOrBand: raw.salaryOrBand ?? raw['Salary / Band'] ?? null,
        applicationFormat: raw.applicationFormat ?? raw['Application Format'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalOrEmail: raw.portalOrEmail ?? raw['Portal / Email'] ?? null,
      };

      const parsed = createNgoJobSchema.safeParse(normalized);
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
      const result = await prisma.ngoJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'NGO_JOB_IMPORT',
      entity: 'NgoJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} NGO/INGO circular(s)`,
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
