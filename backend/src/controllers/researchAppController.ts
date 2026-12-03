import { NextFunction, Request, Response } from 'express';
import { Prisma, ResearchAppStatus, ResearchApplication } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import { parseCsv, toCsv } from '../utils/csv';
import {
  createResearchAppSchema,
  getResearchComplianceFlags,
  listResearchAppsQuerySchema,
  updateResearchAppSchema,
} from '../validators/researchAppValidator';

const TERMINAL_STATUSES = new Set<ResearchAppStatus>([
  ResearchAppStatus.OFFER_OR_COMPLETED,
  ResearchAppStatus.REJECTED_OR_DROPPED,
]);

export function enrichResearchApp(app: ResearchApplication, now = new Date()) {
  const isOverdue = !TERMINAL_STATUSES.has(app.status) && app.closingDate.getTime() < now.getTime();
  const compliance = getResearchComplianceFlags(app);
  return {
    ...app,
    isOverdue,
    msRemaining: app.closingDate.getTime() - now.getTime(),
    compliance,
  };
}

export async function listResearchApps(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const query = listResearchAppsQuerySchema.parse(req.query);
    const now = new Date();

    const where: Prisma.ResearchApplicationWhereInput = { userId };
    if (query.status) where.status = query.status;
    if (query.track) where.track = query.track;
    if (query.fundingType) where.fundingType = query.fundingType;
    if (query.outreachStatus) where.outreachStatus = query.outreachStatus;
    if (query.overdueOnly === 'true') {
      where.closingDate = { lt: now };
      if (!query.status) {
        where.status = {
          notIn: [ResearchAppStatus.OFFER_OR_COMPLETED, ResearchAppStatus.REJECTED_OR_DROPPED],
        };
      }
    }
    if (query.search) {
      where.OR = [
        { institutionName: { contains: query.search, mode: 'insensitive' } },
        { projectTitle: { contains: query.search, mode: 'insensitive' } },
        { researchArea: { contains: query.search, mode: 'insensitive' } },
        { supervisorName: { contains: query.search, mode: 'insensitive' } },
        { countryOrLocation: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.researchApplication.count({ where }),
      prisma.researchApplication.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => enrichResearchApp(item, now)),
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

export async function getResearchAppById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const app = await prisma.researchApplication.findUnique({ where: { id } });
    if (!app) throw new AppError('Research / Thesis / PhD record not found', 404);
    if (app.userId !== userId) throw new AppError('Forbidden', 403);

    res.status(200).json({
      success: true,
      data: { researchApp: enrichResearchApp(app) },
    });
  } catch (err) {
    next(err);
  }
}

export async function createResearchApp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = createResearchAppSchema.parse(req.body);

    const created = await prisma.researchApplication.create({
      data: { userId, ...data },
    });

    await logActivity({
      userId,
      actionType: 'RESEARCH_APP_CREATE',
      entity: 'ResearchApplication',
      metadata: {
        id: created.id,
        institutionName: created.institutionName,
        projectTitle: created.projectTitle,
        track: created.track,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Research / Thesis / PhD entry added',
      data: { researchApp: enrichResearchApp(created) },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateResearchApp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.researchApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Research / Thesis / PhD record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    const data = updateResearchAppSchema.parse(req.body);
    const updated = await prisma.researchApplication.update({ where: { id }, data });

    await logActivity({
      userId,
      actionType: 'RESEARCH_APP_UPDATE',
      entity: 'ResearchApplication',
      metadata: { id: updated.id, status: updated.status },
    });

    res.status(200).json({
      success: true,
      message: 'Research / Thesis / PhD entry updated',
      data: { researchApp: enrichResearchApp(updated) },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteResearchApp(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.researchApplication.findUnique({ where: { id } });
    if (!existing) throw new AppError('Research / Thesis / PhD record not found', 404);
    if (existing.userId !== userId) throw new AppError('Forbidden', 403);

    await prisma.researchApplication.delete({ where: { id } });

    res.status(200).json({ success: true, message: 'Research / Thesis / PhD entry deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportResearchAppsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const items = await prisma.researchApplication.findMany({
      where: { userId },
      orderBy: { closingDate: 'asc' },
    });

    const headers = [
      'institutionName',
      'projectTitle',
      'track',
      'researchArea',
      'supervisorName',
      'outreachStatus',
      'fundingType',
      'stipendOrGrant',
      'countryOrLocation',
      'status',
      'closingDate',
      'portalUrl',
    ];

    const rows = items.map((r) => [
      r.institutionName,
      r.projectTitle,
      r.track,
      r.researchArea ?? '',
      r.supervisorName ?? '',
      r.outreachStatus,
      r.fundingType,
      r.stipendOrGrant ?? '',
      r.countryOrLocation ?? '',
      r.status,
      r.closingDate,
      r.portalUrl ?? '',
    ]);

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="research-thesis-phd-tracker.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function importResearchAppsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawRows: Record<string, unknown>[] = Array.isArray(req.body?.rows)
      ? req.body.rows
      : typeof req.body?.csv === 'string'
        ? parseCsv(req.body.csv)
        : [];

    if (rawRows.length === 0) {
      throw new AppError('No research / thesis / PhD rows found to import', 400);
    }

    const validRecords: Prisma.ResearchApplicationCreateManyInput[] = [];
    const rowErrors: { row: number; errors: string[] }[] = [];

    rawRows.forEach((raw, idx) => {
      const normalized = {
        institutionName: raw.institutionName ?? raw['Institution'] ?? raw.university,
        projectTitle: raw.projectTitle ?? raw['Project Title'] ?? raw.title,
        track: raw.track ?? raw['Track'] ?? 'PHD_APPLICATION',
        researchArea: raw.researchArea ?? raw['Research Area'] ?? null,
        supervisorName: raw.supervisorName ?? raw['Supervisor'] ?? null,
        outreachStatus: raw.outreachStatus ?? raw['Outreach Status'] ?? 'NOT_CONTACTED',
        fundingType: raw.fundingType ?? raw['Funding Type'] ?? 'FULLY_FUNDED_GRA_TA',
        stipendOrGrant: raw.stipendOrGrant ?? raw['Stipend'] ?? null,
        countryOrLocation: raw.countryOrLocation ?? raw['Location'] ?? null,
        status: raw.status ?? raw.Status ?? 'SHORTLISTED_EXPLORING',
        closingDate: raw.closingDate ?? raw['Closing Date'] ?? raw.deadline,
        portalUrl: raw.portalUrl ?? raw['Portal URL'] ?? null,
      };

      const parsed = createResearchAppSchema.safeParse(normalized);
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
      const result = await prisma.researchApplication.createMany({ data: validRecords });
      importedCount = result.count;
    }

    await logActivity({
      userId,
      actionType: 'RESEARCH_APP_IMPORT',
      entity: 'ResearchApplication',
      metadata: { importedCount, skippedCount: rowErrors.length },
    });

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} research / thesis / PhD record(s)`,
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
