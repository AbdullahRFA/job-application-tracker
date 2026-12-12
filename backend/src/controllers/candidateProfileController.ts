import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { upsertCandidateProfileSchema } from '../validators/jobSearchValidator';

export async function getCandidateProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const [user, profile] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          headline: true,
          bio: true,
          phone: true,
          skills: true,
          linkedinUrl: true,
          githubUrl: true,
          portfolioUrl: true,
          experienceSummary: true,
          locationName: true,
        },
      }),
      prisma.candidateProfile.findUnique({ where: { userId } }),
    ]);

    res.status(200).json({
      success: true,
      data: { user, profile },
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertCandidateProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const data = upsertCandidateProfileSchema.parse(req.body);

    const profile = await prisma.candidateProfile.upsert({
      where: { userId },
      create: {
        userId,
        currentCountry: data.currentCountry ?? null,
        workAuthorization: data.workAuthorization ?? null,
        educationSummary: data.educationSummary ?? null,
        experienceItems: (data.experienceItems ?? []) as Prisma.InputJsonValue,
        projectItems: (data.projectItems ?? []) as Prisma.InputJsonValue,
        skillItems: (data.skillItems ?? []) as Prisma.InputJsonValue,
        certifications: data.certifications ?? [],
        languages: data.languages ?? [],
        preferredTitles: data.preferredTitles ?? [],
        preferredLocations: data.preferredLocations ?? [],
        preferredIndustries: data.preferredIndustries ?? [],
        employmentTypes: data.employmentTypes ?? [],
        workMode: data.workMode ?? 'ANY',
        minSalary: data.minSalary ?? null,
        maxSalary: data.maxSalary ?? null,
        experienceLevel: data.experienceLevel ?? null,
        yearsOfExperience: data.yearsOfExperience ?? null,
        verifiedFields: (data.verifiedFields ?? {}) as Prisma.InputJsonValue,
      },
      update: {
        ...(data.currentCountry !== undefined ? { currentCountry: data.currentCountry } : {}),
        ...(data.workAuthorization !== undefined ? { workAuthorization: data.workAuthorization } : {}),
        ...(data.educationSummary !== undefined ? { educationSummary: data.educationSummary } : {}),
        ...(data.experienceItems !== undefined
          ? { experienceItems: data.experienceItems as Prisma.InputJsonValue }
          : {}),
        ...(data.projectItems !== undefined
          ? { projectItems: data.projectItems as Prisma.InputJsonValue }
          : {}),
        ...(data.skillItems !== undefined
          ? { skillItems: data.skillItems as Prisma.InputJsonValue }
          : {}),
        ...(data.certifications !== undefined ? { certifications: data.certifications } : {}),
        ...(data.languages !== undefined ? { languages: data.languages } : {}),
        ...(data.preferredTitles !== undefined ? { preferredTitles: data.preferredTitles } : {}),
        ...(data.preferredLocations !== undefined ? { preferredLocations: data.preferredLocations } : {}),
        ...(data.preferredIndustries !== undefined ? { preferredIndustries: data.preferredIndustries } : {}),
        ...(data.employmentTypes !== undefined ? { employmentTypes: data.employmentTypes } : {}),
        ...(data.workMode !== undefined ? { workMode: data.workMode } : {}),
        ...(data.minSalary !== undefined ? { minSalary: data.minSalary } : {}),
        ...(data.maxSalary !== undefined ? { maxSalary: data.maxSalary } : {}),
        ...(data.experienceLevel !== undefined ? { experienceLevel: data.experienceLevel } : {}),
        ...(data.yearsOfExperience !== undefined ? { yearsOfExperience: data.yearsOfExperience } : {}),
        ...(data.verifiedFields !== undefined
          ? { verifiedFields: data.verifiedFields as Prisma.InputJsonValue }
          : {}),
      },
    });

    // Invalidate previous match scores so Discover & Matches reflects the updated profile only
    await prisma.jobMatch.deleteMany({ where: { userId } });

    res.status(200).json({
      success: true,
      message: 'Candidate profile saved successfully',
      data: { profile },
    });
  } catch (err) {
    next(err);
  }
}
