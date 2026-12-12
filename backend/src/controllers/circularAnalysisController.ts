import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { analyzeBangladeshCircular } from '../services/banglaCircularService';
import {
  analyzeCircularSchema,
  confirmCircularDeadlineSchema,
} from '../validators/jobSearchValidator';

export async function analyzeCircular(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const body = analyzeCircularSchema.parse(req.body);

    const parsed = analyzeBangladeshCircular(body.rawText, body.sourceUrl);
    const analysis = await prisma.circularAnalysis.create({
      data: {
        userId,
        rawText: body.rawText,
        sourceUrl: body.sourceUrl ?? null,
        organization: parsed.organization,
        position: parsed.position,
        educationReq: parsed.educationReq,
        experienceReq: parsed.experienceReq,
        skills: parsed.skills,
        location: parsed.location,
        salary: parsed.salary,
        applicationProcedure: parsed.applicationProcedure,
        applicationUrl: parsed.applicationUrl,
        deadline: parsed.deadline,
        deadlineConfidence: parsed.deadlineConfidence,
        deadlineConfirmed: parsed.deadlineConfidence >= 0.85,
        suggestedTracker: parsed.suggestedTracker,
      },
    });

    res.status(201).json({
      success: true,
      message:
        parsed.deadline && parsed.deadlineConfidence >= 0.85
          ? 'Circular analyzed successfully'
          : 'Circular analyzed — please confirm or enter the exact application deadline',
      data: { analysis },
    });
  } catch (err) {
    next(err);
  }
}

export async function listCircularAnalyses(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await prisma.circularAnalysis.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    res.status(200).json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function getCircularAnalysisById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const analysis = await prisma.circularAnalysis.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!analysis) throw new AppError('Circular analysis not found', 404);
    res.status(200).json({ success: true, data: { analysis } });
  } catch (err) {
    next(err);
  }
}

export async function confirmCircularDeadline(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const body = confirmCircularDeadlineSchema.parse(req.body);

    const existing = await prisma.circularAnalysis.findFirst({ where: { id, userId } });
    if (!existing) throw new AppError('Circular analysis not found', 404);

    const analysis = await prisma.circularAnalysis.update({
      where: { id },
      data: {
        deadline: body.deadline,
        deadlineConfirmed: true,
        deadlineConfidence: 1,
        ...(body.organization ? { organization: body.organization } : {}),
        ...(body.position ? { position: body.position } : {}),
        ...(body.suggestedTracker ? { suggestedTracker: body.suggestedTracker } : {}),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Circular deadline confirmed',
      data: { analysis },
    });
  } catch (err) {
    next(err);
  }
}
