import { RawExternalJob } from '../../services/jobNormalizationService';
import { fetchJsonWithRetry, JobSourceAdapter } from './jobSource.interface';

interface RemotiveJob {
  id?: number;
  url?: string;
  title?: string;
  company_name?: string;
  category?: string;
  tags?: string[];
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

export const remotiveAdapter: JobSourceAdapter = {
  sourceName: 'Remotive',
  async fetchJobs(limit = 30): Promise<RawExternalJob[]> {
    const data = (await fetchJsonWithRetry(
      `https://remotive.com/api/remote-jobs?limit=${Math.min(limit, 50)}`
    )) as { jobs?: RemotiveJob[] };

    const items = Array.isArray(data?.jobs) ? data.jobs : [];
    return items
      .filter((j) => j.title && j.company_name && j.url)
      .map((j) => {
        const loc = j.candidate_required_location?.trim() || 'Worldwide';
        const restrictions =
          loc && !/worldwide|anywhere|remote/i.test(loc)
            ? loc.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
        return {
          sourceName: 'Remotive',
          externalId: String(j.id ?? j.url),
          title: j.title!,
          company: j.company_name!,
          description: j.description || j.title!,
          location: loc,
          industry: j.category ?? null,
          workMode: 'REMOTE',
          countryRestrictions: restrictions,
          requiredSkills: Array.isArray(j.tags) ? j.tags : [],
          employmentType: j.job_type ?? null,
          salaryRange: j.salary?.trim() || null,
          applicationUrl: j.url!,
          publishedAt: j.publication_date ? new Date(j.publication_date) : null,
        };
      });
  },
};
