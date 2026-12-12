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

async function syncSingleAdapter(
  adapter: JobSourceAdapter,
  limitPerSource: number
): Promise<SourceSyncResult> {
  const syncRow = await prisma.jobSourceSync.create({
    data: {
      sourceName: adapter.sourceName,
      status: JobSyncStatus.RUNNING,
    },
  });

  try {
    const rawJobs = await adapter.fetchJobs(limitPerSource);
    const normalizedList = rawJobs.map(normalizeExternalJob);

    const hashes = Array.from(new Set(normalizedList.map((n) => n.contentHash)));
    const existingByHashRows =
      hashes.length > 0
        ? await prisma.discoveredJob.findMany({
            where: { contentHash: { in: hashes } },
            select: { contentHash: true, sourceName: true },
          })
        : [];
    const hashOwnerMap = new Map<string, string>();
    for (const row of existingByHashRows) {
      if (row.contentHash) hashOwnerMap.set(row.contentHash, row.sourceName);
    }

    const toPersist = normalizedList.filter((normalized) => {
      const existingOwner = hashOwnerMap.get(normalized.contentHash);
      return !(existingOwner && existingOwner !== normalized.sourceName);
    });

    const CHUNK_SIZE = 10;
    for (let i = 0; i < toPersist.length; i += CHUNK_SIZE) {
      const chunk = toPersist.slice(i, i + CHUNK_SIZE);
      await Promise.all(
        chunk.map((normalized) => {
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
            return prisma.discoveredJob.upsert({
              where: {
                sourceName_externalId: {
                  sourceName: normalized.sourceName,
                  externalId: normalized.externalId,
                },
              },
              create: dataPayload,
              update: dataPayload,
            });
          }
          return prisma.discoveredJob.create({ data: dataPayload });
        })
      );
    }

    await prisma.jobSourceSync.update({
      where: { id: syncRow.id },
      data: {
        status: JobSyncStatus.SUCCESS,
        jobsCollected: toPersist.length,
        completedAt: new Date(),
      },
    });

    return {
      sourceName: adapter.sourceName,
      status: JobSyncStatus.SUCCESS,
      jobsCollected: toPersist.length,
    };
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
    return {
      sourceName: adapter.sourceName,
      status: JobSyncStatus.FAILED,
      jobsCollected: 0,
      errorMessage: message,
    };
  }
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

  return Promise.all(activeAdapters.map((adapter) => syncSingleAdapter(adapter, limitPerSource)));
}
