import { RawExternalJob } from '../../services/jobNormalizationService';
import { fetchJsonWithRetry, JobSourceAdapter } from './jobSource.interface';

interface HimalayasJob {
  guid?: string;
  title?: string;
  companyName?: string;
  description?: string;
  excerpt?: string;
  locationRestrictions?: string[];
  employmentType?: string;
  seniority?: string[];
  categories?: string[];
  minSalary?: number | null;
  maxSalary?: number | null;
  currency?: string;
  applicationLink?: string;
  pubDate?: number;
}

export const himalayasAdapter: JobSourceAdapter = {
  sourceName: 'Himalayas',
  async fetchJobs(limit = 30): Promise<RawExternalJob[]> {
    const data = (await fetchJsonWithRetry(
      `https://himalayas.app/jobs/api?limit=${Math.min(limit, 50)}`
    )) as { jobs?: HimalayasJob[] };

    const items = Array.isArray(data?.jobs) ? data.jobs : [];
    return items
      .filter((j) => j.title && j.companyName && j.applicationLink)
      .map((j) => {
        const restrictions = Array.isArray(j.locationRestrictions) ? j.locationRestrictions : [];
        const salary =
          j.minSalary || j.maxSalary
            ? `${j.currency || 'USD'} ${j.minSalary ?? ''}${j.maxSalary ? `–${j.maxSalary}` : ''}`.trim()
            : null;
        return {
          sourceName: 'Himalayas',
          externalId: j.guid || j.applicationLink!,
          title: j.title!,
          company: j.companyName!,
          description: j.description || j.excerpt || j.title!,
          location: restrictions.length > 0 ? restrictions.join(', ') : 'Remote (Worldwide)',
          industry: j.categories?.[0] ?? null,
          workMode: 'REMOTE',
          countryRestrictions: restrictions,
          experienceLevel: j.seniority?.[0] ?? null,
          employmentType: j.employmentType ?? null,
          salaryRange: salary,
          applicationUrl: j.applicationLink!,
          publishedAt: j.pubDate ? new Date(j.pubDate * 1000) : null,
        };
      });
  },
};
