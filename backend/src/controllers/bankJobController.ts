import { NextFunction, Request, Response } from 'express';
import { BankJobApplication, BankJobStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createBankJobSchema,
  getBankComplianceFlags,
  listBankJobsQuerySchema,
  updateBankJobSchema,
} from '../validators/bankJobValidator';

const TERMINAL_STATUSES = new Set<BankJobStatus>([
  BankJobStatus.SELECTED,
  BankJobStatus.REJECTED,
]);

export function enrichBankJob(job: BankJobApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(job.status) && job.closingDate.getTime() < now.getTime();
  const compliance = getBankComplianceFlags(job);
  return {
    ...job,
    isOverdue,
    msRemaining: job.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listBankJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listBankJobsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.BankJobApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.bankCategory) where.bankCategory = query.bankCategory;
    if (query.careerTrack) where.careerTrack = query.careerTrack;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = { notIn: [BankJobStatus.SELECTED, BankJobStatus.REJECTED] };
      }
    }
    if (query.search) {
      where.OR = [
        { bankName: { contains: query.search, mode: 'insensitive' } },
        { postName: { contains: query.search, mode: 'insensitive' } },
        { bbJobId: { contains: query.search, mode: 'insensitive' } },
        { minDegreeAndSubject: { contains: query.search, mode: 'insensitive' } },
        { extraRequirements: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.bankJobApplication.count({ where }),
      prisma.bankJobApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichBankJob(item, now)),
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

export async function getBankJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const job = await prisma.bankJobApplication.findUnique({ where: { id } });
    if (!job) throw new AppError('Bank job record not found', 404);
    if (job.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { bankJob: enrichBankJob(job) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createBankJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createBankJobSchema.parse(req.body);

    const created = await prisma.bankJobApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'BANK_JOB_CREATE',
      entity: 'BankJobApplication',
      metadata: {
        id: created.id,
        bankName: created.bankName,
        postName: created.postName,
        bankCategory: created.bankCategory,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Bank job circular added',
      data: { bankJob: enrichBankJob(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateBankJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.bankJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Bank job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateBankJobSchema.parse(req.body);
    const updated = await prisma.bankJobApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'BANK_JOB_UPDATE',
      entity: 'BankJobApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'Bank job circular updated',
      data: { bankJob: enrichBankJob(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteBankJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.bankJobApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Bank job record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.bankJobApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'Bank job record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportBankJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.bankJobApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'bankName',
      'bankCategory',
      'postName',
      'careerTrack',
      'isPermanent',
      'salaryOrGrade',
      'postingScope',
      'thirdDivisionBan',
      'ageLimit',
      'serviceBondDetails',
      'bbJobId',
      'bbCvIdRequired',
      'feeAmount',
      'paymentMethod',
      'admitCardWindow',
      'cleanCibRequired',
      'status',
      'closingDate',
      'portalUrl',
    ];

    const rows = items.map((j) => [
      j.bankName,
      j.bankCategory,
      j.postName,
      j.careerTrack,
      j.isPermanent,
      j.salaryOrGrade ?? '',
      j.postingScope ?? '',
      j.thirdDivisionBan,
      j.ageLimit ?? '',
      j.serviceBondDetails ?? '',
      j.bbJobId ?? '',
      j.bbCvIdRequired,
      j.feeAmount ?? '',
      j.paymentMethod ?? '',
      j.admitCardWindow ?? '',
      j.cleanCibRequired,
      j.status,
      j.closingDate,
      j.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bank-job-applications.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importBankJobsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No bank job rows found to import', 400);
    }

    const validRecords: Prisma.BankJobApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        bankName: raw.bankName ?? raw['Bank Name'] ?? raw.bank,
        bankCategory: raw.bankCategory ?? raw['Bank Category'] ?? 'GOVT_BSC',
        postName: raw.postName ?? raw['Post Name'] ?? raw.post,
        careerTrack: raw.careerTrack ?? raw['Career Track'] ?? 'OFFICER_GENERAL',
        salaryOrGrade: raw.salaryOrGrade ?? raw['Salary / Grade'] ?? null,
        postingScope: raw.postingScope ?? raw['Posting Scope'] ?? null,
        ageLimit: raw.ageLimit ?? raw['Age Limit'] ?? null,
        serviceBondDetails: raw.serviceBondDetails ?? raw['Service Bond'] ?? null,
        bbJobId: raw.bbJobId ?? raw['BB Job ID'] ?? null,
        feeAmount: raw.feeAmount ?? raw['Fee Amount'] ?? null,
        paymentMethod: raw.paymentMethod ?? raw['Payment Method'] ?? null,
        admitCardWindow: raw.admitCardWindow ?? raw['Admit Card Window'] ?? null,
        status: raw.status ?? raw.Status ?? 'NOT_APPLIED_YET',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalUrl: raw.portalUrl ?? raw['Portal URL'] ?? null,
      };

      const parsed = createBankJobSchema.safeParse(normalized);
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
      const result = await prisma.bankJobApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'BANK_JOB_IMPORT',
      entity: 'BankJobApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} bank circular(s)`,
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
