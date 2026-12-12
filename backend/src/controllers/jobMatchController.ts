import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../utils/appError';
import {
  buildCorpusIdf,
  calculateJobMatch,
  CandidateSkillItem,
  DEFAULT_MATCH_WEIGHTS,
  MatchWeights,
} from '../services/jobMatchingService';
import { analyzeSkillGaps } from '../services/skillGapService';
import { calculateMatchesSchema } from '../validators/jobSearchValidator';

const ALGORITHM_VERSION = 'v1.0';

async function loadCandidateContext(userId: string, requestedCvId?: string) {
  const [user, profile, activeCv] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        headline: true,
        skills: true,
        experienceSummary: true,
        locationName: true,
      },
    }),
    prisma.candidateProfile.findUnique({ where: { userId } }),
    requestedCvId
      ? prisma.candidateCV.findFirst({ where: { id: requestedCvId, userId } })
      : prisma.candidateCV.findFirst({
          where: { userId, isActive: true },
          orderBy: { uploadedAt: 'desc' },
        }),
  ]);

  const parsedCv = (activeCv?.extractedData as Record<string, unknown> | null) ?? null;

  const profileSkills: CandidateSkillItem[] = Array.isArray(profile?.skillItems)
    ? (profile!.skillItems as unknown as CandidateSkillItem[])
    : (user?.skills ?? []).map((name) => ({ name, status: 'DEMONSTRATED' }));

  const cvTechSkills = Array.isArray(parsedCv?.technicalSkills)
    ? (parsedCv!.technicalSkills as string[]).map((name) => ({
        name,
        status: 'DEMONSTRATED' as const,
      }))
    : [];

  // Combine profile skills (authoritative) + CV skills
  const mergedSkillsMap = new Map<string, CandidateSkillItem>();
  for (const s of cvTechSkills) mergedSkillsMap.set(s.name.toLowerCase(), s);
  for (const s of profileSkills) mergedSkillsMap.set(s.name.toLowerCase(), s);

  const experienceItems = Array.isArray(profile?.experienceItems)
    ? (profile!.experienceItems as string[])
    : Array.isArray(parsedCv?.experience)
      ? (parsedCv!.experience as string[])
      : [];

  const projectItems = Array.isArray(profile?.projectItems)
    ? (profile!.projectItems as string[])
    : Array.isArray(parsedCv?.projects)
      ? (parsedCv!.projects as string[])
      : [];

  return {
    cv: activeCv,
    profile,
    candidateInput: {
      headline: user?.headline ?? (parsedCv?.headline as string | null) ?? null,
      skills: Array.from(mergedSkillsMap.values()),
      cvText: activeCv?.extractedText ?? null,
      experienceSummary: user?.experienceSummary ?? null,
      experienceItems,
      projectItems,
      yearsOfExperience:
        profile?.yearsOfExperience ??
        (typeof parsedCv?.estimatedYearsExperience === 'number'
          ? parsedCv.estimatedYearsExperience
          : null),
      experienceLevel: profile?.experienceLevel ?? null,
      currentCountry: profile?.currentCountry ?? user?.locationName ?? null,
      workAuthorization: profile?.workAuthorization ?? null,
      preferredTitles: profile?.preferredTitles ?? [],
      preferredEmploymentTypes: profile?.employmentTypes ?? [],
    },
  };
}

export async function calculateJobMatches(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const body = calculateMatchesSchema.parse(req.body || {});
    const weights: MatchWeights = body.weights ?? DEFAULT_MATCH_WEIGHTS;

    const { cv, candidateInput } = await loadCandidateContext(userId, body.cvId);
    const jobs = await prisma.discoveredJob.findMany({
      where: { isExpired: false },
      orderBy: { lastSyncedAt: 'desc' },
      take: 100,
    });

    const corpusIdf = buildCorpusIdf(jobs.map((j) => `${j.title} ${j.description}`));
    const cvId = cv?.id ?? null;
    const now = new Date();

    const evaluated = jobs.map((job) => ({
      job,
      evalResult: calculateJobMatch(
        candidateInput,
        {
          id: job.id,
          title: job.title,
          company: job.company,
          description: job.description,
          location: job.location,
          workMode: job.workMode,
          countryRestrictions: Array.isArray(job.countryRestrictions)
            ? (job.countryRestrictions as string[])
            : [],
          requiredSkills: Array.isArray(job.requiredSkills)
            ? (job.requiredSkills as string[])
            : [],
          preferredSkills: Array.isArray(job.preferredSkills)
            ? (job.preferredSkills as string[])
            : [],
          experienceLevel: job.experienceLevel,
          minYearsExperience: job.minYearsExperience,
          employmentType: job.employmentType,
        },
        weights,
        corpusIdf
      ),
    }));

    let savedMatches: Awaited<ReturnType<typeof prisma.jobMatch.findMany>> = [];

    if (cvId) {
      const CHUNK = 15;
      for (let i = 0; i < evaluated.length; i += CHUNK) {
        const batch = evaluated.slice(i, i + CHUNK);
        const rows = await Promise.all(
          batch.map(({ job, evalResult }) =>
            prisma.jobMatch.upsert({
              where: {
                userId_cvId_jobId_algorithmVersion: {
                  userId,
                  cvId,
                  jobId: job.id,
                  algorithmVersion: ALGORITHM_VERSION,
                },
              },
              create: {
                userId,
                cvId,
                jobId: job.id,
                totalScore: evalResult.totalScore,
                skillScore: evalResult.skillScore,
                relevanceScore: evalResult.relevanceScore,
                experienceScore: evalResult.experienceScore,
                eligibilityStatus: evalResult.eligibilityStatus,
                matchedSkills: evalResult.matchedSkills as unknown as Prisma.InputJsonValue,
                missingSkills: evalResult.missingSkills as unknown as Prisma.InputJsonValue,
                explanation: evalResult.explanation as unknown as Prisma.InputJsonValue,
                algorithmVersion: ALGORITHM_VERSION,
                calculatedAt: now,
              },
              update: {
                totalScore: evalResult.totalScore,
                skillScore: evalResult.skillScore,
                relevanceScore: evalResult.relevanceScore,
                experienceScore: evalResult.experienceScore,
                eligibilityStatus: evalResult.eligibilityStatus,
                matchedSkills: evalResult.matchedSkills as unknown as Prisma.InputJsonValue,
                missingSkills: evalResult.missingSkills as unknown as Prisma.InputJsonValue,
                explanation: evalResult.explanation as unknown as Prisma.InputJsonValue,
                calculatedAt: now,
              },
              include: { job: true },
            })
          )
        );
        savedMatches.push(...rows);
      }
    } else {
      await prisma.jobMatch.deleteMany({
        where: { userId, cvId: null, algorithmVersion: ALGORITHM_VERSION },
      });
      if (evaluated.length > 0) {
        await prisma.jobMatch.createMany({
          data: evaluated.map(({ job, evalResult }) => ({
            userId,
            cvId: null,
            jobId: job.id,
            totalScore: evalResult.totalScore,
            skillScore: evalResult.skillScore,
            relevanceScore: evalResult.relevanceScore,
            experienceScore: evalResult.experienceScore,
            eligibilityStatus: evalResult.eligibilityStatus,
            matchedSkills: evalResult.matchedSkills as unknown as Prisma.InputJsonValue,
            missingSkills: evalResult.missingSkills as unknown as Prisma.InputJsonValue,
            explanation: evalResult.explanation as unknown as Prisma.InputJsonValue,
            algorithmVersion: ALGORITHM_VERSION,
            calculatedAt: now,
          })),
        });
      }
      savedMatches = await prisma.jobMatch.findMany({
        where: { userId, cvId: null, algorithmVersion: ALGORITHM_VERSION },
        include: { job: true },
      });
    }

    savedMatches.sort((a, b) => b.totalScore - a.totalScore);

    res.status(200).json({
      success: true,
      message: `Calculated matches for ${savedMatches.length} discovered jobs`,
      data: { items: savedMatches },
    });
  } catch (err) {
    next(err);
  }
}

export async function listJobMatches(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const eligibility = typeof req.query.eligibility === 'string' ? req.query.eligibility : undefined;
    const minScore = req.query.minScore ? Number(req.query.minScore) : undefined;

    const where: Prisma.JobMatchWhereInput = { userId };
    if (eligibility && ['ELIGIBLE', 'INELIGIBLE', 'UNKNOWN'].includes(eligibility)) {
      where.eligibilityStatus = eligibility as 'ELIGIBLE' | 'INELIGIBLE' | 'UNKNOWN';
    }
    if (typeof minScore === 'number' && !Number.isNaN(minScore)) {
      where.totalScore = { gte: minScore };
    }

    const items = await prisma.jobMatch.findMany({
      where,
      include: { job: true },
      orderBy: [{ totalScore: 'desc' }, { calculatedAt: 'desc' }],
      take: 100,
    });

    res.status(200).json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function getJobMatchById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const match = await prisma.jobMatch.findFirst({
      where: { id: String(req.params.id), userId },
      include: { job: true, cv: true },
    });
    if (!match) throw new AppError('Job match not found', 404);
    res.status(200).json({ success: true, data: { match } });
  } catch (err) {
    next(err);
  }
}

export async function getSkillGaps(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const [profile, matches] = await Promise.all([
      prisma.candidateProfile.findUnique({ where: { userId } }),
      prisma.jobMatch.findMany({
        where: { userId },
        include: { job: { select: { title: true } } },
        orderBy: { totalScore: 'desc' },
        take: 50,
      }),
    ]);

    const gaps = analyzeSkillGaps(
      matches.map((m) => ({
        jobTitle: m.job.title,
        totalScore: m.totalScore,
        missingSkills: Array.isArray(m.missingSkills)
          ? (m.missingSkills as { name: string; mandatory: boolean }[])
          : [],
      })),
      profile?.preferredTitles ?? []
    );

    res.status(200).json({ success: true, data: { gaps } });
  } catch (err) {
    next(err);
  }
}

export async function getJobSearchAnalytics(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [
      discoveredTotal,
      newlyDiscovered24h,
      savedJobs,
      matches,
      applications,
      discoveredBySource,
    ] = await Promise.all([
      prisma.discoveredJob.count({ where: { isExpired: false } }),
      prisma.discoveredJob.count({ where: { createdAt: { gte: yesterday } } }),
      prisma.savedJob.findMany({
        where: { userId },
        include: { job: { select: { sourceName: true, title: true, deadline: true } } },
      }),
      prisma.jobMatch.findMany({
        where: { userId },
        include: { job: { select: { title: true, company: true, sourceName: true, requiredSkills: true } } },
        orderBy: { totalScore: 'desc' },
      }),
      prisma.application.findMany({
        where: { userId },
        select: { id: true, status: true, companyName: true, jobRole: true, deadline: true },
      }),
      prisma.discoveredJob.groupBy({
        by: ['sourceName'],
        _count: { id: true },
      }),
    ]);

    const linkedAppIds = new Set(
      savedJobs.map((s) => s.linkedApplicationId).filter((id): id is string => Boolean(id))
    );
    const appliedFromDiscovery = applications.filter((a) => linkedAppIds.has(a.id));

    const avgMatchScore =
      matches.length > 0
        ? Math.round((matches.reduce((sum, m) => sum + m.totalScore, 0) / matches.length) * 10) / 10
        : 0;

    const appStatusCounts = new Map<string, number>();
    for (const a of applications) {
      appStatusCounts.set(a.status, (appStatusCounts.get(a.status) ?? 0) + 1);
    }

    const skillDemand = new Map<string, number>();
    for (const m of matches) {
      const reqSkills = Array.isArray(m.job.requiredSkills) ? (m.job.requiredSkills as string[]) : [];
      for (const s of reqSkills) {
        skillDemand.set(s, (skillDemand.get(s) ?? 0) + 1);
      }
    }

    const approachingDeadlines = applications.filter(
      (a) => a.deadline.getTime() >= now.getTime() && a.deadline.getTime() <= in7Days.getTime()
    );

    res.status(200).json({
      success: true,
      data: {
        summary: {
          jobsDiscovered: discoveredTotal,
          newlyDiscovered24h,
          jobsSaved: savedJobs.length,
          jobsApplied: appliedFromDiscovery.length,
          totalApplications: applications.length,
          averageMatchScore: avgMatchScore,
        },
        bySource: discoveredBySource.map((s) => ({
          sourceName: s.sourceName,
          count: s._count.id,
        })),
        byApplicationStatus: Array.from(appStatusCounts.entries()).map(([status, count]) => ({
          status,
          count,
        })),
        skillDemandTrends: Array.from(skillDemand.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 12)
          .map(([skill, count]) => ({ skill, count })),
        dailyReport: {
          newlyDiscovered24h,
          topMatches: matches.slice(0, 5),
          approachingDeadlinesCount: approachingDeadlines.length,
          savedJobsCount: savedJobs.length,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getJobSearchBundle(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const sources = ['Himalayas', 'Jobicy', 'RemoteOK', 'Remotive'];

    const [
      profile,
      cvs,
      jobs,
      matches,
      coverLetters,
      savedJobsRaw,
      circulars,
      discoveredBySource,
      discoveredTotal,
      newlyDiscovered24h,
      applications,
      latestSyncs,
    ] = await Promise.all([
      prisma.candidateProfile.findUnique({ where: { userId } }),
      prisma.candidateCV.findMany({
        where: { userId },
        select: {
          id: true,
          fileName: true,
          fileType: true,
          fileSize: true,
          versionNumber: true,
          extractedData: true,
          parsingStatus: true,
          parsingError: true,
          extractionConfidence: true,
          isActive: true,
          uploadedAt: true,
        },
        orderBy: [{ isActive: 'desc' }, { uploadedAt: 'desc' }],
      }),
      prisma.discoveredJob.findMany({
        where: { isExpired: false },
        orderBy: [{ publishedAt: 'desc' }, { lastSyncedAt: 'desc' }],
        take: 60,
      }),
      prisma.jobMatch.findMany({
        where: { userId },
        include: { job: true },
        orderBy: [{ totalScore: 'desc' }, { calculatedAt: 'desc' }],
        take: 100,
      }),
      prisma.coverLetter.findMany({
        where: { userId },
        include: { job: { select: { id: true, title: true, company: true } } },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.savedJob.findMany({
        where: { userId },
        include: { job: true },
        orderBy: { savedAt: 'desc' },
      }),
      prisma.circularAnalysis.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      prisma.discoveredJob.groupBy({
        by: ['sourceName'],
        _count: { id: true },
      }),
      prisma.discoveredJob.count({ where: { isExpired: false } }),
      prisma.discoveredJob.count({ where: { createdAt: { gte: yesterday } } }),
      prisma.application.findMany({
        where: { userId },
        select: { id: true, status: true, deadline: true, updatedAt: true },
      }),
      Promise.all(
        sources.map((sourceName) =>
          prisma.jobSourceSync.findFirst({
            where: { sourceName },
            orderBy: { startedAt: 'desc' },
          })
        )
      ),
    ]);

    const appMap = new Map(applications.map((a) => [a.id, a]));
    const savedJobs = savedJobsRaw.map((s) => ({
      ...s,
      linkedApplication: s.linkedApplicationId ? appMap.get(s.linkedApplicationId) ?? null : null,
    }));

    const skillGaps = analyzeSkillGaps(
      matches.slice(0, 50).map((m) => ({
        jobTitle: m.job.title,
        totalScore: m.totalScore,
        missingSkills: Array.isArray(m.missingSkills)
          ? (m.missingSkills as { name: string; mandatory: boolean }[])
          : [],
      })),
      profile?.preferredTitles ?? []
    );

    const sourceCountMap = new Map(discoveredBySource.map((s) => [s.sourceName, s._count.id]));
    const sourcesStatus = sources.map((sourceName, idx) => ({
      sourceName,
      totalJobs: sourceCountMap.get(sourceName) ?? 0,
      latestSync: latestSyncs[idx] ?? null,
    }));

    const linkedAppIds = new Set(
      savedJobsRaw.map((s) => s.linkedApplicationId).filter((id): id is string => Boolean(id))
    );
    const appliedFromDiscovery = applications.filter((a) => linkedAppIds.has(a.id));
    const avgMatchScore =
      matches.length > 0
        ? Math.round((matches.reduce((sum, m) => sum + m.totalScore, 0) / matches.length) * 10) / 10
        : 0;

    const appStatusCounts = new Map<string, number>();
    for (const a of applications) {
      appStatusCounts.set(a.status, (appStatusCounts.get(a.status) ?? 0) + 1);
    }
    const skillDemand = new Map<string, number>();
    for (const m of matches) {
      const reqSkills = Array.isArray(m.job.requiredSkills) ? (m.job.requiredSkills as string[]) : [];
      for (const s of reqSkills) {
        skillDemand.set(s, (skillDemand.get(s) ?? 0) + 1);
      }
    }
    const approachingDeadlines = applications.filter(
      (a) => a.deadline.getTime() >= now.getTime() && a.deadline.getTime() <= in7Days.getTime()
    );

    res.status(200).json({
      success: true,
      data: {
        profile,
        cvs,
        jobs,
        matches,
        skillGaps,
        coverLetters,
        savedJobs,
        circulars,
        sourcesStatus,
        analytics: {
          summary: {
            jobsDiscovered: discoveredTotal,
            newlyDiscovered24h,
            jobsSaved: savedJobs.length,
            jobsApplied: appliedFromDiscovery.length,
            totalApplications: applications.length,
            averageMatchScore: avgMatchScore,
          },
          bySource: discoveredBySource.map((s) => ({
            sourceName: s.sourceName,
            count: s._count.id,
          })),
          byApplicationStatus: Array.from(appStatusCounts.entries()).map(([status, count]) => ({
            status,
            count,
          })),
          skillDemandTrends: Array.from(skillDemand.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 12)
            .map(([skill, count]) => ({ skill, count })),
          dailyReport: {
            newlyDiscovered24h,
            topMatches: matches.slice(0, 5),
            approachingDeadlinesCount: approachingDeadlines.length,
            savedJobsCount: savedJobs.length,
          },
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
