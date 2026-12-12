export interface SkillGapRecommendation {
  skill: string;
  frequency: number;
  mandatoryCount: number;
  preferredCount: number;
  priorityScore: number;
  priorityLabel: 'HIGH' | 'MEDIUM' | 'LOW';
  recommendation: string;
}

export interface MatchMissingSkillInput {
  jobTitle: string;
  totalScore: number;
  missingSkills: { name: string; mandatory: boolean }[];
}

export function analyzeSkillGaps(
  matches: MatchMissingSkillInput[],
  preferredTitles: string[] = []
): SkillGapRecommendation[] {
  const agg = new Map<
    string,
    { frequency: number; mandatoryCount: number; preferredCount: number; titleRelevanceBoost: number }
  >();

  for (const m of matches) {
    const titleAligned = preferredTitles.some((pt) =>
      m.jobTitle.toLowerCase().includes(pt.toLowerCase())
    );
    for (const ms of m.missingSkills) {
      const entry = agg.get(ms.name) ?? {
        frequency: 0,
        mandatoryCount: 0,
        preferredCount: 0,
        titleRelevanceBoost: 0,
      };
      entry.frequency += 1;
      if (ms.mandatory) entry.mandatoryCount += 1;
      else entry.preferredCount += 1;
      if (titleAligned) entry.titleRelevanceBoost += 1;
      agg.set(ms.name, entry);
    }
  }

  const results: SkillGapRecommendation[] = [];
  for (const [skill, stats] of agg.entries()) {
    const priorityScore =
      stats.mandatoryCount * 3 +
      stats.preferredCount * 1 +
      stats.titleRelevanceBoost * 1.5;

    const priorityLabel: 'HIGH' | 'MEDIUM' | 'LOW' =
      priorityScore >= 6 || stats.mandatoryCount >= 2
        ? 'HIGH'
        : priorityScore >= 3
          ? 'MEDIUM'
          : 'LOW';

    const recommendation =
      stats.mandatoryCount > 0
        ? `Required across ${stats.mandatoryCount} target job(s). Build a hands-on project demonstrating ${skill} and add verified outcomes to your CV.`
        : `Listed as a preferred skill in ${stats.frequency} job(s). Learning ${skill} will boost your competitiveness.`;

    results.push({
      skill,
      frequency: stats.frequency,
      mandatoryCount: stats.mandatoryCount,
      preferredCount: stats.preferredCount,
      priorityScore: Number(priorityScore.toFixed(1)),
      priorityLabel,
      recommendation,
    });
  }

  return results.sort((a, b) => b.priorityScore - a.priorityScore || b.frequency - a.frequency);
}
