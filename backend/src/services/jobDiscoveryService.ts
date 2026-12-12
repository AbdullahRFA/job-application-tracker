import { JobSyncStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { himalayasAdapter } from '../integrations/job-sources/himalayas.adapter';
import { jobicyAdapter } from '../integrations/job-sources/jobicy.adapter';
import { JobSourceAdapter } from '../integrations/job-sources/jobSource.interface';
import { remoteOkAdapter } from '../integrations/job-sources/remoteOk.adapter';
import { remotiveAdapter } from '../integrations/job-sources/remotive.adapter';
import { normalizeExternalJob } from './jobNormalizationService';

const ADAPTERS: JobSourceAdapter[] = [
  himalayasAdapter,
  jobicyAdapter,
  remoteOkAdapter,
  remotiveAdapter,
];

export interface SourceSyncResult {
  sourceName: string;
  status: JobSyncStatus;
  jobsCollected: number;
  errorMessage?: string | null;
}

export async function syncExternalJobSources(
  requestedSources?: string[],
  limitPerSource = 25
): Promise<SourceSyncResult[]> {
  const activeAdapters =
    requestedSources && requestedSources.length > 0
      ? ADAPTERS.filter((a) =>
          requestedSources.some((s) => s.toLowerCase() === a.sourceName.toLowerCase())
        )
      : ADAPTERS;

  const results: SourceSyncResult[] = [];

  for (const adapter of activeAdapters) {
    const syncRow = await prisma.jobSourceSync.create({
      data: {
        sourceName: adapter.sourceName,
        status: JobSyncStatus.RUNNING,
      },
    });

    try {
      const rawJobs = await adapter.fetchJobs(limitPerSource);
      let collected = 0;

      for (const raw of rawJobs) {
        const normalized = normalizeExternalJob(raw);

        // Cross-source duplicate detection via contentHash (FR-11)
        const existingByHash = await prisma.discoveredJob.findFirst({
          where: { contentHash: normalized.contentHash },
          select: { id: true, sourceName: true },
        });
        if (existingByHash && existingByHash.sourceName !== normalized.sourceName) {
          continue;
        }

        const dataPayload = {
          sourceName: normalized.sourceName,
          externalId: normalized.externalId,
          title: normalized.title,
          company: normalized.company,
          description: normalized.description,
          location: normalized.location,
          industry: normalized.industry,
          workMode: normalized.workMode,
          countryRestrictions: normalized.countryRestrictions as Prisma.InputJsonValue,
          requiredSkills: normalized.requiredSkills as Prisma.InputJsonValue,
          preferredSkills: normalized.preferredSkills as Prisma.InputJsonValue,
          experienceLevel: normalized.experienceLevel,
          minYearsExperience: normalized.minYearsExperience,
          employmentType: normalized.employmentType,
          salaryRange: normalized.salaryRange,
          applicationUrl: normalized.applicationUrl,
          publishedAt: normalized.publishedAt,
          deadline: normalized.deadline,
          contentHash: normalized.contentHash,
          lastSyncedAt: new Date(),
        };

        if (normalized.externalId) {
          await prisma.discoveredJob.upsert({
            where: {
              sourceName_externalId: {
                sourceName: normalized.sourceName,
                externalId: normalized.externalId,
              },
            },
            create: dataPayload,
            update: dataPayload,
          });
        } else if (!existingByHash) {
          await prisma.discoveredJob.create({ data: dataPayload });
        }
        collected += 1;
      }

      await prisma.jobSourceSync.update({
        where: { id: syncRow.id },
        data: {
          status: JobSyncStatus.SUCCESS,
          jobsCollected: collected,
          completedAt: new Date(),
        },
      });

      results.push({
        sourceName: adapter.sourceName,
        status: JobSyncStatus.SUCCESS,
        jobsCollected: collected,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown sync error';
      await prisma.jobSourceSync.update({
        where: { id: syncRow.id },
        data: {
          status: JobSyncStatus.FAILED,
          errorMessage: message.slice(0, 1000),
          completedAt: new Date(),
        },
      });
      results.push({
        sourceName: adapter.sourceName,
        status: JobSyncStatus.FAILED,
        jobsCollected: 0,
        errorMessage: message,
      });
    }
  }

  return results;
}
