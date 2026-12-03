import { NextFunction, Request, Response } from 'express';
import {
  MediaAviationJobApplication,
  MediaAviationJobStatus,
  Prisma,
} from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createMediaAviationJobSchema,
  getMediaAviationComplianceFlags,
  listMediaAviationJobsQuerySchema,
  updateMediaAviationJobSchema,
} from '../validators/mediaAviationJobValidator';

const TERMINAL_STATUSES = new Set<MediaAviationJobStatus>([
  MediaAviationJobStatus.OFFER_RECEIVED,
  MediaAviationJobStatus.REJECTED,
]);

export function enrichMediaAviationJob(job: MediaAviationJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getMediaAviationComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listMediaAviationJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listMediaAviationJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.MediaAviationJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.sector) where.sector = query.sector;
    if (query.hiringMode) where.hiringMode = query.hiringMode;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [MediaAviationJobStatus.OFFER_RECEIVED, MediaAviationJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { organizationName: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { departmentOrRoleTrack: { contains: query.search, mode: 'insensitive' } },
        { workLocation: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.mediaAviationJobApplication.count({ where }),
      prisma.mediaAviationJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichMediaAviationJob(item, now)),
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

export async function getMediaAviationJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.mediaAviationJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('Media/Aviation/Hospitality job record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { mediaAviationJob: enrichMediaAviationJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createMediaAviationJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createMediaAviationJobSchema.parse(req.body);

    const created = await prisma.mediaAviationJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'MEDIA_AVIATION_JOB_CREATE',
      entity: 'MediaAviationJobApplication',
      metadata: {
        id: created.id,
        organizationName: created.organizationName,
        postName: created.postName,
        sector: created.sector,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Media / Aviation / Hospitality circular added',
      data: { mediaAviationJob: enrichMediaAviationJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMediaAviationJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.mediaAviationJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Media/Aviation/Hospitality job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateMediaAviationJobSchema.parse(req.body);
    const updated = await prisma.mediaAviationJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'MEDIA_AVIATION_JOB_UPDATE',
      entity: 'MediaAviationJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'Media / Aviation / Hospitality circular updated',
      data: { mediaAviationJob: enrichMediaAviationJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteMediaAviationJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.mediaAviationJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Media/Aviation/Hospitality job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.mediaAviationJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'Media / Aviation / Hospitality record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportMediaAviationJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.mediaAviationJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'organizationName',
      'postName',
      'sector',
      'departmentOrRoleTrack',
      'hiringMode',
      'workLocation',
      'compensationBreakdown',
      'status',
      'closingDate',
      'portalUrl',
    ];

    const rows = items.map((j) => [
      j.organizationName,
      j.postName,
      j.sector,
      j.departmentOrRoleTrack ?? '',
      j.hiringMode,
      j.workLocation ?? '',
      j.compensationBreakdown ?? '',
      j.status,
      j.closingDate,
      j.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="media-aviation-hospitality-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importMediaAviationJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No media/aviation/hospitality job rows found to import', 400);
    }

    const validRecords: Prisma.MediaAviationJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        organizationName: raw.organizationName ?? raw['Organization'] ?? raw.company,
        postName: raw.postName ?? raw['Post Name'] ?? raw.post,
        sector: raw.sector ?? raw['Sector'] ?? 'AVIATION',
        departmentOrRoleTrack: raw.departmentOrRoleTrack ?? raw['Department'] ?? null,
        hiringMode: raw.hiringMode ?? raw['Hiring Mode'] ?? 'ONLINE_PORTAL',
        workLocation: raw.workLocation ?? raw['Location'] ?? null,
        compensationBreakdown: raw.compensationBreakdown ?? raw['Compensation'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalUrl: raw.portalUrl ?? raw['Portal URL'] ?? null,
      };

      const parsed = createMediaAviationJobSchema.safeParse(normalized);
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
      const result = await prisma.mediaAviationJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'MEDIA_AVIATION_JOB_IMPORT',
      entity: 'MediaAviationJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} media/aviation/hospitality circular(s)`,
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
