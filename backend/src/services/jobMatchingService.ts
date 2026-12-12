import { EligibilityStatus } from '@prisma/client';
import { evaluateJobEligibility } from './jobEligibilityService';
import { normalizeSkillName } from './skillDictionary';

export type SkillLearningStatus = 'DEMONSTRATED' | 'LEARNING';

export interface CandidateSkillItem {
  name: string;
  proficiency?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  status?: SkillLearningStatus;
}

export interface MatchCandidateInput {
  headline?: string | null;
  skills: CandidateSkillItem[];
  cvText?: string | null;
  experienceSummary?: string | null;
  experienceItems?: string[];
  projectItems?: string[];
  yearsOfExperience?: number | null;
  experienceLevel?: string | null;
  currentCountry?: string | null;
  workAuthorization?: string | null;
  preferredTitles?: string[];
  preferredEmploymentTypes?: string[];
}

export interface MatchJobInput {
  id: string;
  title: string;
  company: string;
  description: string;
  location?: string | null;
  workMode?: string | null;
  countryRestrictions?: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  experienceLevel?: string | null;
  minYearsExperience?: number | null;
  employmentType?: string | null;
}

export interface MatchWeights {
  skill: number;
  relevance: number;
  experience: number;
}

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  skill: 0.45,
  relevance: 0.30,
  experience: 0.25,
};

export interface JobMatchEvaluation {
  totalScore: number;
  skillScore: number;
  relevanceScore: number;
  experienceScore: number;
  eligibilityStatus: EligibilityStatus;
  matchedSkills: { name: string; status: SkillLearningStatus; mandatory: boolean }[];
  missingSkills: { name: string; mandatory: boolean }[];
  explanation: {
    eligibilityReasons: string[];
    reasons: string[];
    mandatoryMissingSkills: string[];
    weightsUsed: MatchWeights;
  };
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'you', 'are', 'our', 'that', 'this', 'from', 'will', 'have',
  'your', 'all', 'can', 'not', 'but', 'was', 'were', 'has', 'had', 'into', 'about', 'more',
  'who', 'what', 'when', 'where', 'which', 'their', 'they', 'them', 'been', 'being', 'also',
  'work', 'team', 'role', 'job', 'experience', 'using', 'build', 'working', 'skills',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function buildTfMap(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of tokens) {
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const len = tokens.length || 1;
  const tf = new Map<string, number>();
  for (const [term, count] of counts.entries()) {
    tf.set(term, count / len);
  }
  return tf;
}

/**
 * Computes absolute TF-IDF cosine similarity between candidate text and job description.
 * Per SRS 10.3: Never normalizes by batch maximum so weak matches never appear as 100%.
 */
export function computeAbsoluteTfIdfSimilarity(
  candidateText: string,
  jobText: string,
  corpusIdf?: Map<string, number>
): number {
  const candTokens = tokenize(candidateText);
  const jobTokens = tokenize(jobText);
  if (candTokens.length === 0 || jobTokens.length === 0) return 0;

  const candTf = buildTfMap(candTokens);
  const jobTf = buildTfMap(jobTokens);
  const vocab = new Set<string>([...candTf.keys(), ...jobTf.keys()]);

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const term of vocab) {
    const idf = corpusIdf?.get(term) ?? (candTf.has(term) && jobTf.has(term) ? 1.5 : 1.0);
    const a = (candTf.get(term) ?? 0) * idf;
    const b = (jobTf.get(term) ?? 0) * idf;
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }

  if (normA === 0 || normB === 0) return 0;
  const cosine = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  // Calibrate raw cosine (typical strong overlap ~0.35-0.65) to 0-100 without batch max scaling
  return Math.min(100, Math.round(cosine * 140 * 10) / 10);
}

export function buildCorpusIdf(documents: string[]): Map<string, number> {
  const df = new Map<string, number>();
  const totalDocs = Math.max(1, documents.length);
  for (const doc of documents) {
    const unique = new Set(tokenize(doc));
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }
  const idf = new Map<string, number>();
  for (const [term, freq] of df.entries()) {
    idf.set(term, Math.log((totalDocs + 1) / (freq + 1)) + 1);
  }
  return idf;
}

function evaluateExperienceFit(candidate: MatchCandidateInput, job: MatchJobInput): {
  score: number;
  reason: string;
} {
  const hasProExp = (candidate.experienceItems?.length ?? 0) > 0 || Boolean(candidate.experienceSummary?.trim());
  const hasProjects = (candidate.projectItems?.length ?? 0) > 0;
  const candYears = candidate.yearsOfExperience ?? (hasProExp ? 1 : 0);
  const reqYears = job.minYearsExperience ?? null;

  let score = 50;
  let reason = 'Baseline experience alignment.';

  if (reqYears !== null && reqYears > 0) {
    if (candYears >= reqYears) {
      score = hasProExp ? 95 : 75;
      reason = hasProExp
        ? `Professional experience (${candYears} yrs) meets ${reqYears}+ yrs requirement.`
        : `Project/academic background aligns with ${reqYears}+ yrs requirement, though formal employment history is limited.`;
    } else if (candYears > 0) {
      score = Math.max(30, Math.round((candYears / reqYears) * 80));
      reason = `Partial experience match (${candYears} yrs vs ${reqYears}+ yrs required).`;
    } else if (hasProjects) {
      score = 40;
      reason = `Has project experience but lacks required ${reqYears}+ yrs of professional employment.`;
    } else {
      score = 15;
      reason = `Lacks required ${reqYears}+ yrs experience.`;
    }
  } else if (job.experienceLevel === 'INTERN' || job.experienceLevel === 'ENTRY') {
    score = hasProExp ? 95 : hasProjects ? 85 : 65;
    reason = hasProjects || hasProExp
      ? 'Strong fit for entry-level / internship role based on projects & background.'
      : 'Suitable for entry-level consideration.';
  } else if (job.experienceLevel === 'SENIOR') {
    score = candYears >= 4 && hasProExp ? 92 : hasProExp ? 55 : 25;
    reason =
      candYears >= 4 && hasProExp
        ? 'Seniority aligns with verified multi-year professional experience.'
        : 'Senior role requires deeper verified professional experience beyond projects.';
  } else {
    score = hasProExp ? 80 : hasProjects ? 65 : 50;
    reason = hasProExp
      ? 'Verified professional experience supports this role.'
      : hasProjects
        ? 'Relevant project experience identified (distinguished from professional employment).'
        : 'Experience level not explicitly specified by job.';
  }

  return { score: Math.min(100, Math.max(0, score)), reason };
}

export function calculateJobMatch(
  candidate: MatchCandidateInput,
  job: MatchJobInput,
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS,
  corpusIdf?: Map<string, number>
): JobMatchEvaluation {
  const skillMap = new Map<string, SkillLearningStatus>();
  for (const s of candidate.skills) {
    const canon = normalizeSkillName(s.name).toLowerCase();
    const status: SkillLearningStatus = s.status === 'LEARNING' ? 'LEARNING' : 'DEMONSTRATED';
    const existing = skillMap.get(canon);
    if (!existing || status === 'DEMONSTRATED') {
      skillMap.set(canon, status);
    }
  }

  const reqSkills = job.requiredSkills.map(normalizeSkillName);
  const prefSkills = job.preferredSkills
    .map(normalizeSkillName)
    .filter((s) => !reqSkills.includes(s));

  const matchedSkills: { name: string; status: SkillLearningStatus; mandatory: boolean }[] = [];
  const missingSkills: { name: string; mandatory: boolean }[] = [];

  let earnedPoints = 0;
  let totalPossiblePoints = 0;

  for (const skill of reqSkills) {
    const weight = 2.0;
    totalPossiblePoints += weight;
    const status = skillMap.get(skill.toLowerCase());
    if (status === 'DEMONSTRATED') {
      earnedPoints += weight;
      matchedSkills.push({ name: skill, status: 'DEMONSTRATED', mandatory: true });
    } else if (status === 'LEARNING') {
      earnedPoints += weight * 0.5;
      matchedSkills.push({ name: skill, status: 'LEARNING', mandatory: true });
    } else {
      missingSkills.push({ name: skill, mandatory: true });
    }
  }

  for (const skill of prefSkills) {
    const weight = 1.0;
    totalPossiblePoints += weight;
    const status = skillMap.get(skill.toLowerCase());
    if (status === 'DEMONSTRATED') {
      earnedPoints += weight;
      matchedSkills.push({ name: skill, status: 'DEMONSTRATED', mandatory: false });
    } else if (status === 'LEARNING') {
      earnedPoints += weight * 0.5;
      matchedSkills.push({ name: skill, status: 'LEARNING', mandatory: false });
    } else {
      missingSkills.push({ name: skill, mandatory: false });
    }
  }

  const skillScore =
    totalPossiblePoints > 0
      ? Math.round((earnedPoints / totalPossiblePoints) * 1000) / 10
      : 50;

  const candidateCorpus = [
    candidate.headline ?? '',
    candidate.skills.map((s) => s.name).join(' '),
    candidate.experienceSummary ?? '',
    (candidate.experienceItems ?? []).join(' '),
    (candidate.projectItems ?? []).join(' '),
    candidate.cvText ?? '',
  ].join(' ');

  const titleBonus = (candidate.preferredTitles ?? []).some((pt) =>
    job.title.toLowerCase().includes(pt.toLowerCase()) || pt.toLowerCase().includes(job.title.toLowerCase())
  )
    ? 12
    : 0;

  const rawRelevance = computeAbsoluteTfIdfSimilarity(
    candidateCorpus,
    `${job.title} ${job.description}`,
    corpusIdf
  );
  const relevanceScore = Math.min(100, Math.round((rawRelevance + titleBonus) * 10) / 10);

  const expFit = evaluateExperienceFit(candidate, job);
  const experienceScore = expFit.score;

  const totalScore = Math.min(
    100,
    Math.round(
      (weights.skill * skillScore +
        weights.relevance * relevanceScore +
        weights.experience * experienceScore) *
        10
    ) / 10
  );

  const eligibility = evaluateJobEligibility(
    {
      currentCountry: candidate.currentCountry,
      workAuthorization: candidate.workAuthorization,
      yearsOfExperience: candidate.yearsOfExperience,
      preferredEmploymentTypes: candidate.preferredEmploymentTypes,
    },
    {
      location: job.location,
      workMode: job.workMode,
      countryRestrictions: job.countryRestrictions,
      minYearsExperience: job.minYearsExperience,
      employmentType: job.employmentType,
      description: job.description,
    }
  );

  const mandatoryMissingSkills = missingSkills
    .filter((m) => m.mandatory)
    .map((m) => m.name);

  const reasons: string[] = [
    `Matched ${matchedSkills.length} of ${reqSkills.length + prefSkills.length} listed skills (Skill score: ${skillScore}%).`,
    `Job description relevance: ${relevanceScore}%${titleBonus > 0 ? ' (includes preferred title alignment)' : ''}.`,
    expFit.reason,
  ];
  if (mandatoryMissingSkills.length > 0) {
    reasons.push(`Missing mandatory skills: ${mandatoryMissingSkills.slice(0, 5).join(', ')}.`);
  }

  return {
    totalScore,
    skillScore,
    relevanceScore,
    experienceScore,
    eligibilityStatus: eligibility.status,
    matchedSkills,
    missingSkills,
    explanation: {
      eligibilityReasons: eligibility.reasons,
      reasons,
      mandatoryMissingSkills,
      weightsUsed: weights,
    },
  };
}
