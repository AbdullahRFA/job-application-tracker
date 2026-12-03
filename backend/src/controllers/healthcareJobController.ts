import { NextFunction, Request, Response } from 'express';
import { HealthcareJobApplication, HealthcareJobStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createHealthcareJobSchema,
  getHealthcareComplianceFlags,
  listHealthcareJobsQuerySchema,
  updateHealthcareJobSchema,
} from '../validators/healthcareJobValidator';

const TERMINAL_STATUSES = new Set<HealthcareJobStatus>([
  HealthcareJobStatus.OFFER_RECEIVED,
  HealthcareJobStatus.REJECTED,
]);

export function enrichHealthcareJob(job: HealthcareJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getHealthcareComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listHealthcareJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listHealthcareJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.HealthcareJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.sectorTrack) where.sectorTrack = query.sectorTrack;
    if (query.licenseBody) where.licenseBody = query.licenseBody;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [HealthcareJobStatus.OFFER_RECEIVED, HealthcareJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { organizationName: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { workLocation: { contains: query.search, mode: 'insensitive' } },
        { walkInVenue: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.healthcareJobApplication.count({ where }),
      prisma.healthcareJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichHealthcareJob(item, now)),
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

export async function getHealthcareJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.healthcareJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('Healthcare/Pharma job record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { healthcareJob: enrichHealthcareJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createHealthcareJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createHealthcareJobSchema.parse(req.body);

    const created = await prisma.healthcareJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'HEALTHCARE_JOB_CREATE',
      entity: 'HealthcareJobApplication',
      metadata: {
        id: created.id,
        organizationName: created.organizationName,
        postName: created.postName,
        sectorTrack: created.sectorTrack,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Healthcare / Pharma circular added',
      data: { healthcareJob: enrichHealthcareJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateHealthcareJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.healthcareJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Healthcare/Pharma job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateHealthcareJobSchema.parse(req.body);
    const updated = await prisma.healthcareJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'HEALTHCARE_JOB_UPDATE',
      entity: 'HealthcareJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'Healthcare / Pharma circular updated',
      data: { healthcareJob: enrichHealthcareJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteHealthcareJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.healthcareJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Healthcare/Pharma job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.healthcareJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'Healthcare / Pharma record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportHealthcareJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.healthcareJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'organizationName',
      'postName',
      'sectorTrack',
      'licenseBody',
      'licenseRegType',
      'degreeSubjectReq',
      'workLocation',
      'hiringMode',
      'walkInVenue',
      'salaryPackage',
      'status',
      'closingDate',
      'portalUrl',
    ];

    const rows = items.map((j) => [
      j.organizationName,
      j.postName,
      j.sectorTrack,
      j.licenseBody,
      j.licenseRegType ?? '',
      j.degreeSubjectReq ?? '',
      j.workLocation ?? '',
      j.hiringMode,
      j.walkInVenue ?? '',
      j.salaryPackage ?? '',
      j.status,
      j.closingDate,
      j.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="healthcare-pharma-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importHealthcareJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No healthcare/pharma job rows found to import', 400);
    }

    const validRecords: Prisma.HealthcareJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        organizationName: raw.organizationName ?? raw['Organization'] ?? raw.company,
        postName: raw.postName ?? raw['Post Name'] ?? raw.post,
        sectorTrack: raw.sectorTrack ?? raw['Sector Track'] ?? 'PHARMA_PLANT_QA_QC',
        licenseBody: raw.licenseBody ?? raw['License Body'] ?? 'NONE',
        licenseRegType: raw.licenseRegType ?? raw['License Reg Type'] ?? null,
        degreeSubjectReq: raw.degreeSubjectReq ?? raw['Degree Requirement'] ?? null,
        workLocation: raw.workLocation ?? raw['Work Location'] ?? null,
        hiringMode: raw.hiringMode ?? raw['Hiring Mode'] ?? 'ONLINE_PORTAL',
        walkInVenue: raw.walkInVenue ?? raw['Walk-In Venue'] ?? null,
        salaryPackage: raw.salaryPackage ?? raw['Salary'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalUrl: raw.portalUrl ?? raw['Portal URL'] ?? null,
      };

      const parsed = createHealthcareJobSchema.safeParse(normalized);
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
      const result = await prisma.healthcareJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'HEALTHCARE_JOB_IMPORT',
      entity: 'HealthcareJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} healthcare/pharma circular(s)`,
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
