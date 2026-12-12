import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import {
  exportCoverLetterDocx,
  generateEvidenceBasedCoverLetter,
} from '../services/coverLetterService';
import {
  generateCoverLetterSchema,
  updateCoverLetterSchema,
} from '../validators/jobSearchValidator';

export async function generateCoverLetter(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const body = generateCoverLetterSchema.parse(req.body);

    const [user, profile, job, cv] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true, headline: true, skills: true, experienceSummary: true },
      }),
      prisma.candidateProfile.findUnique({ where: { userId } }),
      prisma.discoveredJob.findUnique({ where: { id: body.jobId } }),
      body.cvId
        ? prisma.candidateCV.findFirst({ where: { id: body.cvId, userId } })
        : prisma.candidateCV.findFirst({
            where: { userId, isActive: true },
            orderBy: { uploadedAt: 'desc' },
          }),
    ]);

    if (!user) throw new AppError('User not found', 404);
    if (!job) throw new AppError('Discovered job not found', 404);

    const parsedCv = (cv?.extractedData as Record<string, unknown> | null) ?? null;

    const verifiedSkills = Array.from(
      new Set([
        ...(user.skills ?? []),
        ...(Array.isArray(profile?.skillItems)
          ? (profile!.skillItems as { name: string; status?: string }[])
              .filter((s) => s.status !== 'LEARNING')
              .map((s) => s.name)
          : []),
        ...(Array.isArray(parsedCv?.technicalSkills)
          ? (parsedCv!.technicalSkills as string[])
          : []),
      ])
    );

    const experienceItems = Array.isArray(profile?.experienceItems)
      ? (profile!.experienceItems as string[])
      : Array.isArray(parsedCv?.experience)
        ? (parsedCv!.experience as string[])
        : user.experienceSummary
          ? [user.experienceSummary]
          : [];

    const projectItems = Array.isArray(profile?.projectItems)
      ? (profile!.projectItems as string[])
      : Array.isArray(parsedCv?.projects)
        ? (parsedCv!.projects as string[])
        : [];

    const draft = generateEvidenceBasedCoverLetter({
      candidateName: user.name,
      candidateEmail: user.email,
      candidateHeadline: user.headline,
      verifiedSkills,
      experienceItems,
      projectItems,
      educationSummary: profile?.educationSummary ?? null,
      jobTitle: job.title,
      companyName: job.company,
      requiredSkills: Array.isArray(job.requiredSkills) ? (job.requiredSkills as string[]) : [],
    });

    const coverLetter = await prisma.coverLetter.create({
      data: {
        userId,
        jobId: job.id,
        cvId: cv?.id ?? null,
        title: draft.title,
        content: draft.content,
        evidenceReferences: draft.evidenceReferences as unknown as Prisma.InputJsonValue,
      },
      include: {
        job: { select: { id: true, title: true, company: true } },
      },
    });

    res.status(201).json({
      success: true,
      message: 'Evidence-based cover letter draft generated',
      data: { coverLetter },
    });
  } catch (err) {
    next(err);
  }
}

export async function listCoverLetters(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await prisma.coverLetter.findMany({
      where: { userId: req.user!.id },
      include: { job: { select: { id: true, title: true, company: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    res.status(200).json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function getCoverLetterById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const coverLetter = await prisma.coverLetter.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: { job: true },
    });
    if (!coverLetter) throw new AppError('Cover letter not found', 404);
    res.status(200).json({ success: true, data: { coverLetter } });
  } catch (err) {
    next(err);
  }
}

export async function updateCoverLetter(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const body = updateCoverLetterSchema.parse(req.body);

    const existing = await prisma.coverLetter.findFirst({ where: { id, userId } });
    if (!existing) throw new AppError('Cover letter not found', 404);

    const coverLetter = await prisma.coverLetter.update({
      where: { id },
      data: body,
      include: { job: { select: { id: true, title: true, company: true } } },
    });

    res.status(200).json({
      success: true,
      message: 'Cover letter updated',
      data: { coverLetter },
    });
  } catch (err) {
    next(err);
  }
}

export async function exportCoverLetter(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);
    const format = req.query.format === 'docx' ? 'docx' : 'txt';

    const coverLetter = await prisma.coverLetter.findFirst({ where: { id, userId } });
    if (!coverLetter) throw new AppError('Cover letter not found', 404);

    const safeName = (coverLetter.title || 'cover-letter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (format === 'docx') {
      const buffer = await exportCoverLetterDocx(coverLetter.title || 'Cover Letter', coverLetter.content);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}.docx"`);
      res.send(buffer);
      return;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.txt"`);
    res.send(coverLetter.content);
  } catch (err) {
    next(err);
  }
}

export async function deleteCoverLetter(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = String(req.params.id);

    const existing = await prisma.coverLetter.findFirst({ where: { id, userId } });
    if (!existing) throw new AppError('Cover letter not found', 404);

    await prisma.coverLetter.delete({ where: { id } });
    res.status(200).json({ success: true, message: 'Cover letter draft deleted' });
  } catch (err) {
    next(err);
  }
}
