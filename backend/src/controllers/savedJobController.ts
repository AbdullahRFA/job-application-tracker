import { NextFunction, Request, Response } from 'express';
import { ApplicationStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { logActivity } from '../services/activityService';
import {
  createAppFromSavedJobSchema,
  saveJobSchema,
} from '../validators/jobSearchValidator';

export async function saveJob(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const body = saveJobSchema.parse(req.body);

    const job = await prisma.discoveredJob.findUnique({ where: { id: body.jobId } });
    if (!job) throw new AppError('Discovered job not found', 404);

    const saved = await prisma.savedJob.upsert({
      where: { userId_jobId: { userId, jobId: body.jobId } },
      create: {
        userId,
        jobId: body.jobId,
        notes: body.notes ?? null,
      },
      update: {
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
      },
      include: { job: true },
    });

    res.status(201).json({
      success: true,
      message: 'Job saved for review',
      data: { savedJob: saved },
    });
  } catch (err) {
    next(err);
  }
}

export async function listSavedJobs(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const savedJobs = await prisma.savedJob.findMany({
      where: { userId },
      include: { job: true },
      orderBy: { savedAt: 'desc' },
    });

    const linkedIds = savedJobs
      .map((s) => s.linkedApplicationId)
      .filter((id): id is string => Boolean(id));

    const linkedApps =
      linkedIds.length > 0
        ? await prisma.application.findMany({
            where: { id: { in: linkedIds }, userId },
            select: { id: true, status: true, deadline: true, updatedAt: true },
          })
        : [];
    const appMap = new Map(linkedApps.map((a) => [a.id, a]));

    const items = savedJobs.map((s) => ({
      ...s,
      linkedApplication: s.linkedApplicationId ? appMap.get(s.linkedApplicationId) ?? null : null,
    }));

    res.status(200).json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function deleteSavedJob(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const existing = await prisma.savedJob.findFirst({ where: { id, userId } });
    if (!existing) throw new AppError('Saved job not found', 404);

    await prisma.savedJob.delete({ where: { id } });
    res.status(200).json({ success: true, message: 'Saved job removed' });
  } catch (err) {
    next(err);
  }
}

export async function createApplicationFromSavedJob(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const savedId = String(req.params.id);
    const body = createAppFromSavedJobSchema.parse(req.body);

    const saved = await prisma.savedJob.findFirst({
      where: { id: savedId, userId },
      include: { job: true },
    });
    if (!saved) throw new AppError('Saved job not found', 404);

    // FR-38: Duplicate Application Prevention
    if (saved.linkedApplicationId) {
      const existingLinked = await prisma.application.findFirst({
        where: { id: saved.linkedApplicationId, userId },
      });
      if (existingLinked) {
        throw new AppError('An application for this saved job already exists in your tracker.', 409);
      }
    }

    const existingDuplicate = await prisma.application.findFirst({
      where: {
        userId,
        OR: [
          ...(body.jobPostLink ? [{ jobPostLink: body.jobPostLink }] : []),
          {
            AND: [
              { companyName: { equals: body.companyName, mode: 'insensitive' } },
              { jobRole: { equals: body.jobRole, mode: 'insensitive' } },
            ],
          },
        ],
      },
    });
    if (existingDuplicate) {
      throw new AppError(
        `Duplicate application prevented: "${body.companyName} — ${body.jobRole}" is already in your Application Tracker.`,
        409
      );
    }

    const application = await prisma.application.create({
      data: {
        userId,
        companyName: body.companyName,
        jobRole: body.jobRole,
        deadline: body.deadline,
        status: body.status as ApplicationStatus,
        jobPostLink: body.jobPostLink ?? saved.job.applicationUrl,
        jobDescription: body.jobDescription ?? saved.job.description,
        salaryRange: body.salaryRange ?? saved.job.salaryRange,
        action: body.action ?? `Apply via ${saved.job.sourceName}`,
      },
    });

    await prisma.savedJob.update({
      where: { id: saved.id },
      data: { linkedApplicationId: application.id },
    });

    await logActivity({
      userId,
      actionType: 'APP_CREATE',
      entity: 'Application',
      ipAddress: req.ip || 'unknown',
      metadata: {
        applicationId: application.id,
        fromSavedJobId: saved.id,
        sourceName: saved.job.sourceName,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Application added to tracker successfully',
      data: { application },
    });
  } catch (err) {
    next(err);
  }
}
