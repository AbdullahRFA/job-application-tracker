import { NextFunction, Request, Response } from 'express';
import { Prisma, UniversityJobApplication, UniversityJobStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createUniversityJobSchema,
  getUniversityComplianceFlags,
  listUniversityJobsQuerySchema,
  updateUniversityJobSchema,
} from '../validators/universityJobValidator';

const TERMINAL_STATUSES = new Set<UniversityJobStatus>([
  UniversityJobStatus.SELECTED,
  UniversityJobStatus.REJECTED,
]);

export function enrichUniversityJob(job: UniversityJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getUniversityComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listUniversityJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listUniversityJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.UniversityJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.sector) where.sector = query.sector;
    if (query.submissionMode) where.submissionMode = query.submissionMode;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [UniversityJobStatus.SELECTED, UniversityJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { universityName: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { department: { contains: query.search, mode: 'insensitive' } },
        { faculty: { contains: query.search, mode: 'insensitive' } },
        { campusLocation: { contains: query.search, mode: 'insensitive' } },
        { memoOrRefNumber: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.universityJobApplication.count({ where }),
      prisma.universityJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichUniversityJob(item, now)),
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

export async function getUniversityJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.universityJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('University job record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { universityJob: enrichUniversityJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createUniversityJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createUniversityJobSchema.parse(req.body);

    const created = await prisma.universityJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'UNIV_JOB_CREATE',
      entity: 'UniversityJobApplication',
      metadata: {
        id: created.id,
        universityName: created.universityName,
        postName: created.postName,
        sector: created.sector,
      },
    });

    res.status(201).json({
      success: true,
      message: 'University job circular added',
      data: { universityJob: enrichUniversityJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUniversityJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.universityJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('University job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateUniversityJobSchema.parse(req.body);
    const updated = await prisma.universityJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'UNIV_JOB_UPDATE',
      entity: 'UniversityJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'University job circular updated',
      data: { universityJob: enrichUniversityJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUniversityJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.universityJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('University job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.universityJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'University job record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportUniversityJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.universityJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'universityName',
      'sector',
      'postName',
      'department',
      'faculty',
      'campusLocation',
      'postType',
      'payScaleOrSalary',
      'submissionMode',
      'hardcopySets',
      'thirdDivisionBan',
      'prescribedFormRequired',
      'nocRequired',
      'status',
      'closingDate',
      'hardcopyDeadline',
      'feeAmount',
      'memoOrRefNumber',
      'portalOrEmail',
    ];

    const rows = items.map((j) => [
      j.universityName,
      j.sector,
      j.postName,
      j.department ?? '',
      j.faculty ?? '',
      j.campusLocation ?? '',
      j.postType,
      j.payScaleOrSalary ?? '',
      j.submissionMode,
      j.hardcopySets ?? '',
      j.thirdDivisionBan,
      j.prescribedFormRequired,
      j.nocRequired,
      j.status,
      j.closingDate,
      j.hardcopyDeadline ?? '',
      j.feeAmount ?? '',
      j.memoOrRefNumber ?? '',
      j.portalOrEmail ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="university-job-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importUniversityJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No university job rows found to import', 400);
    }

    const validRecords: Prisma.UniversityJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        universityName: raw.universityName ?? raw['University Name'] ?? raw.university,
        sector: raw.sector ?? raw.Sector ?? 'PUBLIC',
        postName: raw.postName ?? raw['Post Name'] ?? raw.post,
        department: raw.department ?? raw.Department ?? null,
        faculty: raw.faculty ?? raw.Faculty ?? null,
        campusLocation: raw.campusLocation ?? raw['Campus Location'] ?? null,
        postType: raw.postType ?? raw['Post Type'] ?? 'PERMANENT',
        payScaleOrSalary: raw.payScaleOrSalary ?? raw['Pay Scale / Salary'] ?? null,
        submissionMode: raw.submissionMode ?? raw['Submission Mode'] ?? 'ONLINE_AND_HARDCOPY',
        hardcopySets: raw.hardcopySets ?? raw['Hardcopy Sets'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        hardcopyDeadline: raw.hardcopyDeadline ?? raw['Hardcopy Deadline'] ?? null,
        feeAmount: raw.feeAmount ?? raw['Fee Amount'] ?? null,
        memoOrRefNumber: raw.memoOrRefNumber ?? raw['Memo / Ref Number'] ?? null,
        portalOrEmail: raw.portalOrEmail ?? raw['Portal / Email'] ?? null,
      };

      const parsed = createUniversityJobSchema.safeParse(normalized);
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
      const result = await prisma.universityJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'UNIV_JOB_IMPORT',
      entity: 'UniversityJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} university circular(s)`,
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
