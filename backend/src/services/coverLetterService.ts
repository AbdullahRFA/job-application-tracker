import { Document, Packer, Paragraph, TextRun } from 'docx';

export interface CoverLetterEvidenceItem {
  claim: string;
  source: 'PROFILE' | 'CV_EXPERIENCE' | 'CV_PROJECT' | 'CV_SKILL' | 'USER_CONFIRMED';
  detail: string;
}

export interface CoverLetterDraftInput {
  candidateName: string;
  candidateEmail: string;
  candidateHeadline?: string | null;
  verifiedSkills: string[];
  experienceItems: string[];
  projectItems: string[];
  educationSummary?: string | null;
  jobTitle: string;
  companyName: string;
  requiredSkills: string[];
}

export interface GeneratedCoverLetter {
  title: string;
  content: string;
  evidenceReferences: CoverLetterEvidenceItem[];
}

export function generateEvidenceBasedCoverLetter(input: CoverLetterDraftInput): GeneratedCoverLetter {
  const evidence: CoverLetterEvidenceItem[] = [];
  const lowerVerified = new Set(input.verifiedSkills.map((s) => s.toLowerCase()));
  const matchedVerifiedSkills = input.requiredSkills.filter((req) =>
    lowerVerified.has(req.toLowerCase())
  );
  const highlightSkills =
    matchedVerifiedSkills.length > 0
      ? matchedVerifiedSkills.slice(0, 6)
      : input.verifiedSkills.slice(0, 6);

  if (highlightSkills.length > 0) {
    evidence.push({
      claim: `Demonstrated proficiency in ${highlightSkills.join(', ')}`,
      source: 'CV_SKILL',
      detail: `Verified from candidate profile/CV skill list`,
    });
  }

  const topExperience = input.experienceItems.slice(0, 2);
  for (const exp of topExperience) {
    evidence.push({
      claim: exp,
      source: 'CV_EXPERIENCE',
      detail: 'Directly sourced from verified work experience',
    });
  }

  const topProjects = input.projectItems.slice(0, 2);
  for (const proj of topProjects) {
    evidence.push({
      claim: proj,
      source: 'CV_PROJECT',
      detail: 'Directly sourced from verified project portfolio',
    });
  }

  if (input.educationSummary) {
    evidence.push({
      claim: input.educationSummary,
      source: 'PROFILE',
      detail: 'Candidate education background',
    });
  }

  const lines: string[] = [
    `${input.candidateName}`,
    input.candidateHeadline ? `${input.candidateHeadline}` : '',
    `Email: ${input.candidateEmail}`,
    '',
    `Hiring Team,`,
    `${input.companyName}`,
    '',
    `Subject: Application for ${input.jobTitle}`,
    '',
    `Dear Hiring Manager,`,
    '',
    `I am writing to express my interest in the ${input.jobTitle} position at ${input.companyName}.`,
  ];

  if (highlightSkills.length > 0) {
    lines.push(
      `My background includes verified hands-on experience with ${highlightSkills.join(', ')}, which directly aligns with the technical requirements of this role.`
    );
  }

  if (topExperience.length > 0) {
    lines.push('');
    lines.push('Relevant Professional Experience:');
    for (const exp of topExperience) {
      lines.push(`• ${exp}`);
    }
  }

  if (topProjects.length > 0) {
    lines.push('');
    lines.push('Selected Verified Projects:');
    for (const proj of topProjects) {
      lines.push(`• ${proj}`);
    }
  }

  if (input.educationSummary) {
    lines.push('');
    lines.push(`Academic Background: ${input.educationSummary}`);
  }

  lines.push(
    '',
    `Thank you for considering my application. I would welcome the opportunity to discuss how my verified skills and experience can contribute to ${input.companyName}.`,
    '',
    `Sincerely,`,
    `${input.candidateName}`
  );

  return {
    title: `${input.jobTitle} — ${input.companyName}`,
    content: lines.filter((l, idx) => !(l === '' && lines[idx - 1] === '')).join('\n'),
    evidenceReferences: evidence,
  };
}

export async function exportCoverLetterDocx(title: string, content: string): Promise<Buffer> {
  const paragraphs = content.split('\n').map(
    (line) =>
      new Paragraph({
        children: [new TextRun({ text: line, size: 22 })],
        spacing: { after: 120 },
      })
  );

  const doc = new Document({
    title,
    sections: [{ children: paragraphs }],
  });

  return Packer.toBuffer(doc);
}
