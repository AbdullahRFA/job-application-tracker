import { EligibilityStatus } from '@prisma/client';

export interface EligibilityCandidateInput {
  currentCountry?: string | null;
  workAuthorization?: string | null;
  yearsOfExperience?: number | null;
  educationSummary?: string | null;
  certifications?: string[];
  preferredEmploymentTypes?: string[];
}

export interface EligibilityJobInput {
  location?: string | null;
  workMode?: string | null;
  countryRestrictions?: string[] | null;
  minYearsExperience?: number | null;
  employmentType?: string | null;
  description: string;
}

export interface EligibilityResult {
  status: EligibilityStatus;
  reasons: string[];
}

export function evaluateJobEligibility(
  candidate: EligibilityCandidateInput,
  job: EligibilityJobInput
): EligibilityResult {
  const reasons: string[] = [];
  let hasIneligible = false;
  let hasUnknown = false;

  const restrictions = (job.countryRestrictions ?? []).map((c) => c.trim()).filter(Boolean);
  const locationText = (job.location ?? '').trim();
  const isWorldwide =
    /worldwide|anywhere|global/i.test(locationText) ||
    restrictions.some((r) => /worldwide|anywhere|global/i.test(r));

  // 1. Country / Location check (FR-14: missing job location must NOT auto-mark ELIGIBLE)
  if (!isWorldwide) {
    if (restrictions.length > 0) {
      if (!candidate.currentCountry) {
        hasUnknown = true;
        reasons.push(
          `Job restricts location to [${restrictions.join(', ')}], but your current country is not set.`
        );
      } else {
        const candidateCountry = candidate.currentCountry.trim().toLowerCase();
        const matchesCountry = restrictions.some(
          (r) => r.toLowerCase().includes(candidateCountry) || candidateCountry.includes(r.toLowerCase())
        );
        if (!matchesCountry) {
          hasIneligible = true;
          reasons.push(
            `Country restriction [${restrictions.join(', ')}] does not match your country (${candidate.currentCountry}).`
          );
        } else {
          reasons.push(`Matches country requirement (${candidate.currentCountry}).`);
        }
      }
    } else if (!locationText) {
      hasUnknown = true;
      reasons.push('Job location and country restrictions are not specified.');
    }
  } else {
    reasons.push('Open worldwide / remote without country restriction.');
  }

  // 2. Work authorization check
  if (/us work authorization|citizen only|security clearance|green card/i.test(job.description)) {
    if (!candidate.workAuthorization) {
      hasUnknown = true;
      reasons.push('Job mentions work authorization/citizenship requirements; verify your authorization.');
    }
  }

  // 3. Experience requirement check
  if (typeof job.minYearsExperience === 'number' && job.minYearsExperience > 0) {
    if (candidate.yearsOfExperience === null || candidate.yearsOfExperience === undefined) {
      hasUnknown = true;
      reasons.push(
        `Job requires ${job.minYearsExperience}+ years of experience, but your years of experience is not specified.`
      );
    } else if (candidate.yearsOfExperience < job.minYearsExperience) {
      hasIneligible = true;
      reasons.push(
        `Requires ${job.minYearsExperience}+ years of experience (profile has ${candidate.yearsOfExperience} yrs).`
      );
    } else {
      reasons.push(`Meets minimum experience (${candidate.yearsOfExperience} >= ${job.minYearsExperience} yrs).`);
    }
  }

  // 4. Employment type preference mismatch check
  if (
    job.employmentType &&
    candidate.preferredEmploymentTypes &&
    candidate.preferredEmploymentTypes.length > 0
  ) {
    const jobEmp = job.employmentType.toLowerCase();
    const matchesEmp = candidate.preferredEmploymentTypes.some((p) =>
      jobEmp.includes(p.toLowerCase()) || p.toLowerCase().includes(jobEmp)
    );
    if (!matchesEmp) {
      reasons.push(`Note: Employment type (${job.employmentType}) differs from your preferred types.`);
    }
  }

  if (hasIneligible) {
    return { status: EligibilityStatus.INELIGIBLE, reasons };
  }
  if (hasUnknown) {
    return { status: EligibilityStatus.UNKNOWN, reasons };
  }
  if (reasons.length === 0) {
    reasons.push('All known requirements are satisfied.');
  }
  return { status: EligibilityStatus.ELIGIBLE, reasons };
}
