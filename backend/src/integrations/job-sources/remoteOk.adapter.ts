import { RawExternalJob } from '../../services/jobNormalizationService';
import { fetchJsonWithRetry, JobSourceAdapter } from './jobSource.interface';

interface RemoteOkJob {
  id?: string | number;
  position?: string;
  company?: string;
  description?: string;
  location?: string;
  tags?: string[];
  url?: string;
  apply_url?: string;
  date?: string;
  salary_min?: number;
  salary_max?: number;
}

export const remoteOkAdapter: JobSourceAdapter = {
  sourceName: 'RemoteOK',
  async fetchJobs(limit = 30): Promise<RawExternalJob[]> {
    const data = await fetchJsonWithRetry('https://remoteok.com/api');
    const rows = Array.isArray(data) ? (data as RemoteOkJob[]) : [];

    return rows
      .filter((j) => j.position && j.company && (j.apply_url || j.url))
      .slice(0, limit)
      .map((j) => {
        const loc = j.location?.trim() || 'Remote';
        const restrictions =
          loc && !/remote|worldwide|anywhere/i.test(loc)
            ? loc.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
        const salary =
          j.salary_min || j.salary_max
            ? `USD ${j.salary_min ?? ''}${j.salary_max ? `–${j.salary_max}` : ''}`.trim()
            : null;
        return {
          sourceName: 'RemoteOK',
          externalId: String(j.id ?? j.url),
          title: j.position!,
          company: j.company!,
          description: j.description || j.position!,
          location: loc,
          industry: j.tags?.[0] ?? null,
          workMode: 'REMOTE',
          countryRestrictions: restrictions,
          requiredSkills: Array.isArray(j.tags) ? j.tags : [],
          salaryRange: salary,
          applicationUrl: j.apply_url || j.url!,
          publishedAt: j.date ? new Date(j.date) : null,
        };
      });
  },
};
