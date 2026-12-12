import { RawExternalJob } from '../../services/jobNormalizationService';

export interface JobSourceAdapter {
  readonly sourceName: string;
  fetchJobs(limit?: number): Promise<RawExternalJob[]>;
}

export async function fetchJsonWithRetry(url: string, timeoutMs = 8000, retries = 1): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'JobApplicationTracker/1.0 (+https://github.com/AbdullahRFA/job-application-tracker)',
          Accept: 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} from ${url}`);
      }
      return await res.json();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`Failed fetching ${url}`);
}
