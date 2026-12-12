import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { syncExternalJobSources } from '../services/jobDiscoveryService';
import {
  listDiscoveredJobsQuerySchema,
  syncJobsBodySchema,
} from '../validators/jobSearchValidator';

export async function listDiscoveredJobs(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listDiscoveredJobsQuerySchema.parse(req.query);
    const where: Prisma.DiscoveredJobWhereInput = { isExpired: false };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { company: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.company) {
      where.company = { contains: query.company, mode: 'insensitive' };
    }
    if (query.location) {
      where.location = { contains: query.location, mode: 'insensitive' };
    }
    if (query.industry) {
      where.industry = { contains: query.industry, mode: 'insensitive' };
    }
    if (query.employmentType) {
      where.employmentType = { contains: query.employmentType, mode: 'insensitive' };
    }
    if (query.experienceLevel) {
      where.experienceLevel = { equals: query.experienceLevel, mode: 'insensitive' };
    }
    if (query.workMode) {
      where.workMode = { equals: query.workMode, mode: 'insensitive' };
    }
    if (query.sourceName) {
      where.sourceName = { equals: query.sourceName, mode: 'insensitive' };
    }

    const [total, items] = await Promise.all([
      prisma.discoveredJob.count({ where }),
      prisma.discoveredJob.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { lastSyncedAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    const filteredItems = query.skill
      ? items.filter((job) => {
          const sLower = query.skill!.toLowerCase();
          const reqArr = Array.isArray(job.requiredSkills) ? (job.requiredSkills as string[]) : [];
          const prefArr = Array.isArray(job.preferredSkills) ? (job.preferredSkills as string[]) : [];
          return (
            reqArr.some((s) => s.toLowerCase().includes(sLower)) ||
            prefArr.some((s) => s.toLowerCase().includes(sLower)) ||
            job.description.toLowerCase().includes(sLower)
          );
        })
      : items;

    res.status(200).json({
      success: true,
      data: {
        items: filteredItems,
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

export async function getDiscoveredJobById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const job = await prisma.discoveredJob.findUnique({ where: { id: String(req.params.id) } });
    if (!job) throw new AppError('Discovered job not found', 404);
    res.status(200).json({ success: true, data: { job } });
  } catch (err) {
    next(err);
  }
}

export async function syncJobSources(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = syncJobsBodySchema.parse(req.body || {});
    const results = await syncExternalJobSources(body.sources, body.limitPerSource);
    res.status(200).json({
      success: true,
      message: 'External job source synchronization completed',
      data: { results },
    });
  } catch (err) {
    next(err);
  }
}

export async function getJobSourcesStatus(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sources = ['Himalayas', 'Jobicy', 'RemoteOK', 'Remotive'];
    const statuses = await Promise.all(
      sources.map(async (sourceName) => {
        const [latestSync, totalJobs] = await Promise.all([
          prisma.jobSourceSync.findFirst({
            where: { sourceName },
            orderBy: { startedAt: 'desc' },
          }),
          prisma.discoveredJob.count({ where: { sourceName } }),
        ]);
        return {
          sourceName,
          totalJobs,
          latestSync,
        };
      })
    );

    res.status(200).json({ success: true, data: { sources: statuses } });
  } catch (err) {
    next(err);
  }
}
