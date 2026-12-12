import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { CvParsingStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import { extractTextFromBuffer, parseCvText } from '../services/cvParsingService';

const CV_STORAGE_DIR = path.resolve(process.cwd(), 'private_uploads', 'cvs');

function getSafeFileType(filename: string, mimetype: string): 'PDF' | 'DOCX' | 'TXT' | null {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.pdf' || mimetype === 'application/pdf') return 'PDF';
  if (
    ext === '.docx' ||
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'DOCX';
  }
  if (ext === '.txt' || mimetype === 'text/plain') return 'TXT';
  return null;
}

export async function uploadCv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const file = req.file;
    if (!file) {
      throw new AppError('CV file (PDF, DOCX, or TXT) is required', 400);
    }

    const fileType = getSafeFileType(file.originalname, file.mimetype);
    if (!fileType) {
      throw new AppError('Invalid file format. Only PDF, DOCX, and TXT are allowed.', 400);
    }

    await fs.mkdir(CV_STORAGE_DIR, { recursive: true });
    const fileKey = `${userId}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${fileType.toLowerCase()}`;
    const fullPath = path.join(CV_STORAGE_DIR, fileKey);
    await fs.writeFile(fullPath, file.buffer);

    const existingCount = await prisma.candidateCV.count({ where: { userId } });

    let parsingStatus: CvParsingStatus = CvParsingStatus.PROCESSING;
    let extractedText: string | null = null;
    let extractedData: Prisma.InputJsonValue | undefined;
    let extractionConfidence: number | null = null;
    let parsingError: string | null = null;

    try {
      extractedText = await extractTextFromBuffer(file.buffer, fileType);
      const parsed = parseCvText(extractedText);
      extractedData = parsed.extractedData as unknown as Prisma.InputJsonValue;
      extractionConfidence = parsed.extractionConfidence;
      parsingStatus = CvParsingStatus.COMPLETED;
    } catch (parseErr) {
      parsingStatus = CvParsingStatus.FAILED;
      parsingError = parseErr instanceof Error ? parseErr.message : 'Failed to parse CV file';
    }

    if (existingCount === 0) {
      await prisma.candidateCV.updateMany({ where: { userId }, data: { isActive: false } });
    }

    const cv = await prisma.candidateCV.create({
      data: {
        userId,
        fileName: file.originalname.slice(0, 200),
        fileKey,
        fileType,
        fileSize: file.size,
        versionNumber: existingCount + 1,
        extractedText,
        extractedData: extractedData ?? Prisma.JsonNull,
        parsingStatus,
        parsingError,
        extractionConfidence,
        isActive: existingCount === 0,
      },
    });

    res.status(201).json({
      success: true,
      message:
        parsingStatus === CvParsingStatus.COMPLETED
          ? 'CV uploaded and parsed successfully'
          : 'CV uploaded, but parsing encountered an issue',
      data: { cv },
    });
  } catch (err) {
    next(err);
  }
}

export async function listCvs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const cvs = await prisma.candidateCV.findMany({
      where: { userId },
      orderBy: [{ isActive: 'desc' }, { uploadedAt: 'desc' }],
    });
    res.status(200).json({ success: true, data: { items: cvs } });
  } catch (err) {
    next(err);
  }
}

export async function getCvById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const cvId = String(req.params.id);
    const cv = await prisma.candidateCV.findFirst({
      where: { id: cvId, userId },
    });
    if (!cv) throw new AppError('CV not found', 404);
    res.status(200).json({ success: true, data: { cv } });
  } catch (err) {
    next(err);
  }
}

export async function activateCv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const cvId = String(req.params.id);
    const cv = await prisma.candidateCV.findFirst({ where: { id: cvId, userId } });
    if (!cv) throw new AppError('CV not found', 404);

    await prisma.$transaction([
      prisma.candidateCV.updateMany({ where: { userId }, data: { isActive: false } }),
      prisma.candidateCV.update({ where: { id: cv.id }, data: { isActive: true } }),
    ]);

    const updated = await prisma.candidateCV.findUnique({ where: { id: cv.id } });
    res.status(200).json({ success: true, message: 'Active CV updated', data: { cv: updated } });
  } catch (err) {
    next(err);
  }
}

export async function reparseCv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const cvId = String(req.params.id);
    const cv = await prisma.candidateCV.findFirst({ where: { id: cvId, userId } });
    if (!cv) throw new AppError('CV not found', 404);

    let text = cv.extractedText || '';
    if (!text) {
      const fullPath = path.join(CV_STORAGE_DIR, cv.fileKey);
      const buffer = await fs.readFile(fullPath);
      text = await extractTextFromBuffer(buffer, cv.fileType);
    }

    const parsed = parseCvText(text);
    const updated = await prisma.candidateCV.update({
      where: { id: cv.id },
      data: {
        extractedText: parsed.extractedText,
        extractedData: parsed.extractedData as unknown as Prisma.InputJsonValue,
        extractionConfidence: parsed.extractionConfidence,
        parsingStatus: CvParsingStatus.COMPLETED,
        parsingError: null,
      },
    });

    res.status(200).json({ success: true, message: 'CV reparsed successfully', data: { cv: updated } });
  } catch (err) {
    next(err);
  }
}

export async function deleteCv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const cvId = String(req.params.id);
    const cv = await prisma.candidateCV.findFirst({ where: { id: cvId, userId } });
    if (!cv) throw new AppError('CV not found', 404);

    const extracted = (cv.extractedData as Record<string, unknown> | null) ?? null;

    // 1. Delete CV and any matches specifically tied to this CV version
    await prisma.jobMatch.deleteMany({ where: { userId, cvId: cv.id } });
    await prisma.candidateCV.delete({ where: { id: cv.id } });
    await fs.unlink(path.join(CV_STORAGE_DIR, cv.fileKey)).catch(() => {});

    // 2. Check remaining CVs; promote newest if the active CV was deleted
    const remainingCvs = await prisma.candidateCV.findMany({
      where: { userId },
      orderBy: { uploadedAt: 'desc' },
    });

    if (cv.isActive && remainingCvs.length > 0) {
      await prisma.candidateCV.update({
        where: { id: remainingCvs[0].id },
        data: { isActive: true },
      });
    }

    // 3. Remove deleted CV's extracted fields from CandidateProfile
    const profile = await prisma.candidateProfile.findUnique({ where: { userId } });
    if (profile) {
      if (remainingCvs.length === 0) {
        // No CVs left — clear extracted CV information from profile
        await prisma.candidateProfile.update({
          where: { userId },
          data: {
            educationSummary: null,
            experienceItems: [] as Prisma.InputJsonValue,
            projectItems: [] as Prisma.InputJsonValue,
            skillItems: [] as Prisma.InputJsonValue,
            languages: [],
            yearsOfExperience: null,
          },
        });
      } else if (extracted) {
        const cvSkills = new Set(
          Array.isArray(extracted.technicalSkills)
            ? (extracted.technicalSkills as string[]).map((s) => s.toLowerCase())
            : []
        );
        const cvExp = new Set(
          Array.isArray(extracted.experience)
            ? (extracted.experience as string[]).map((s) => s.trim())
            : []
        );
        const cvProj = new Set(
          Array.isArray(extracted.projects)
            ? (extracted.projects as string[]).map((s) => s.trim())
            : []
        );
        const cvLangs = new Set(
          Array.isArray(extracted.languages)
            ? (extracted.languages as string[]).map((s) => s.toLowerCase())
            : []
        );
        const cvEdu = Array.isArray(extracted.education)
          ? (extracted.education as string[]).join(' | ').trim()
          : '';

        const currentSkills = Array.isArray(profile.skillItems)
          ? (profile.skillItems as { name: string; status?: string }[])
          : [];
        const currentExp = Array.isArray(profile.experienceItems)
          ? (profile.experienceItems as string[])
          : [];
        const currentProj = Array.isArray(profile.projectItems)
          ? (profile.projectItems as string[])
          : [];

        await prisma.candidateProfile.update({
          where: { userId },
          data: {
            skillItems: currentSkills.filter(
              (s) => !cvSkills.has((s.name || '').toLowerCase())
            ) as unknown as Prisma.InputJsonValue,
            experienceItems: currentExp.filter(
              (e) => !cvExp.has(e.trim())
            ) as unknown as Prisma.InputJsonValue,
            projectItems: currentProj.filter(
              (p) => !cvProj.has(p.trim())
            ) as unknown as Prisma.InputJsonValue,
            languages: profile.languages.filter((l) => !cvLangs.has(l.toLowerCase())),
            ...(cvEdu && profile.educationSummary?.trim() === cvEdu
              ? { educationSummary: null }
              : {}),
            ...(typeof extracted.estimatedYearsExperience === 'number' &&
            profile.yearsOfExperience === extracted.estimatedYearsExperience
              ? { yearsOfExperience: null }
              : {}),
          },
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'CV and its extracted profile data deleted permanently',
    });
  } catch (err) {
    next(err);
  }
}
