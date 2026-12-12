import crypto from 'crypto';
import { extractSkillsFromText, normalizeSkillName } from './skillDictionary';

export interface RawExternalJob {
  sourceName: string;
  externalId?: string | null;
  title: string;
  company: string;
  description: string;
  location?: string | null;
  industry?: string | null;
  workMode?: string | null;
  countryRestrictions?: string[] | null;
  requiredSkills?: string[] | null;
  preferredSkills?: string[] | null;
  experienceLevel?: string | null;
  minYearsExperience?: number | null;
  employmentType?: string | null;
  salaryRange?: string | null;
  applicationUrl: string;
  publishedAt?: Date | string | null;
  deadline?: Date | string | null;
}

export interface NormalizedJobRecord {
  sourceName: string;
  externalId: string | null;
  title: string;
  company: string;
  description: string;
  location: string | null;
  industry: string | null;
  workMode: string | null;
  countryRestrictions: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  experienceLevel: string | null;
  minYearsExperience: number | null;
  employmentType: string | null;
  salaryRange: string | null;
  applicationUrl: string;
  publishedAt: Date | null;
  deadline: Date | null;
  contentHash: string;
}

export function canonicalizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'].forEach((p) =>
      parsed.searchParams.delete(p)
    );
    return parsed.toString().replace(/\/+$/, '').toLowerCase();
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

export function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function inferExperienceYears(text: string): { level: string | null; minYears: number | null } {
  const lower = text.toLowerCase();
  const yearsMatch = lower.match(/(\d+)\+?\s*(?:-\s*\d+\s*)?(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i);
  const minYears = yearsMatch ? Number(yearsMatch[1]) : null;

  let level: string | null = null;
  if (/\b(intern|internship|trainee)\b/i.test(lower)) level = 'INTERN';
  else if (/\b(junior|entry[- ]level|fresher|associate)\b/i.test(lower)) level = 'ENTRY';
  else if (/\b(senior|sr\.|staff|principal|lead)\b/i.test(lower)) level = 'SENIOR';
  else if (/\b(mid[- ]level|intermediate)\b/i.test(lower) || (minYears !== null && minYears >= 2 && minYears <= 4)) {
    level = 'MID';
  } else if (minYears !== null && minYears >= 5) {
    level = 'SENIOR';
  }

  return { level, minYears };
}

export function computeJobContentHash(company: string, title: string, applicationUrl: string): string {
  const normCompany = company.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normUrl = canonicalizeUrl(applicationUrl);
  return crypto
    .createHash('sha256')
    .update(`${normCompany}|${normTitle}|${normUrl}`)
    .digest('hex');
}

export function normalizeExternalJob(raw: RawExternalJob): NormalizedJobRecord {
  const cleanDescription = stripHtml(raw.description || '');
  const extracted = extractSkillsFromText(`${raw.title} ${cleanDescription}`);
  const explicitRequired = (raw.requiredSkills ?? []).map(normalizeSkillName).filter(Boolean);
  const explicitPreferred = (raw.preferredSkills ?? []).map(normalizeSkillName).filter(Boolean);

  const requiredSet = new Set<string>(
    explicitRequired.length > 0 ? explicitRequired : extracted.technical
  );
  const preferredSet = new Set<string>(
    explicitPreferred.filter((s) => !requiredSet.has(s))
  );
  if (preferredSet.size === 0) {
    for (const s of extracted.soft) {
      if (!requiredSet.has(s)) preferredSet.add(s);
    }
  }

  const inferred = inferExperienceYears(`${raw.title} ${cleanDescription}`);
  const location = raw.location?.trim() || null;
  const workMode =
    raw.workMode?.trim() ||
    (location && /remote|worldwide|anywhere/i.test(location) ? 'REMOTE' : null);

  const countryRestrictions =
    raw.countryRestrictions && raw.countryRestrictions.length > 0
      ? raw.countryRestrictions
      : [];

  return {
    sourceName: raw.sourceName.trim(),
    externalId: raw.externalId ? String(raw.externalId).trim() : null,
    title: raw.title.trim(),
    company: raw.company.trim(),
    description: cleanDescription,
    location,
    industry: raw.industry?.trim() || null,
    workMode,
    countryRestrictions,
    requiredSkills: Array.from(requiredSet),
    preferredSkills: Array.from(preferredSet),
    experienceLevel: raw.experienceLevel?.trim() || inferred.level,
    minYearsExperience: raw.minYearsExperience ?? inferred.minYears,
    employmentType: raw.employmentType?.trim() || null,
    salaryRange: raw.salaryRange?.trim() || null,
    applicationUrl: raw.applicationUrl.trim(),
    publishedAt: raw.publishedAt ? new Date(raw.publishedAt) : null,
    deadline: raw.deadline ? new Date(raw.deadline) : null,
    contentHash: computeJobContentHash(raw.company, raw.title, raw.applicationUrl),
  };
}
