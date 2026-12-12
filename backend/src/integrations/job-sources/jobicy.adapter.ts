import { RawExternalJob } from '../../services/jobNormalizationService';
import { fetchJsonWithRetry, JobSourceAdapter } from './jobSource.interface';

interface JobicyJob {
  id?: number | string;
  url?: string;
  jobTitle?: string;
  companyName?: string;
  jobIndustry?: string[];
  jobType?: string[];
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  annualSalaryMin?: string | number;
  annualSalaryMax?: string | number;
  salaryCurrency?: string;
}

export const jobicyAdapter: JobSourceAdapter = {
  sourceName: 'Jobicy',
  async fetchJobs(limit = 30): Promise<RawExternalJob[]> {
    const data = (await fetchJsonWithRetry(
      `https://jobicy.com/api/v2/remote-jobs?count=${Math.min(limit, 50)}`
    )) as { jobs?: JobicyJob[] };

    const items = Array.isArray(data?.jobs) ? data.jobs : [];
    return items
      .filter((j) => j.jobTitle && j.companyName && j.url)
      .map((j) => {
        const geo = j.jobGeo?.trim() || '';
        const restrictions =
          geo && !/anywhere|worldwide/i.test(geo)
            ? geo.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
        const salary =
          j.annualSalaryMin || j.annualSalaryMax
            ? `${j.salaryCurrency || 'USD'} ${j.annualSalaryMin ?? ''}${j.annualSalaryMax ? `–${j.annualSalaryMax}` : ''}`.trim()
            : null;
        return {
          sourceName: 'Jobicy',
          externalId: String(j.id ?? j.url),
          title: j.jobTitle!,
          company: j.companyName!,
          description: j.jobDescription || j.jobExcerpt || j.jobTitle!,
          location: geo || 'Remote',
          industry: Array.isArray(j.jobIndustry) ? j.jobIndustry[0] ?? null : null,
          workMode: 'REMOTE',
          countryRestrictions: restrictions,
          experienceLevel: j.jobLevel ?? null,
          employmentType: Array.isArray(j.jobType) ? j.jobType[0] ?? null : null,
          salaryRange: salary,
          applicationUrl: j.url!,
          publishedAt: j.pubDate ? new Date(j.pubDate) : null,
        };
      });
  },
};
