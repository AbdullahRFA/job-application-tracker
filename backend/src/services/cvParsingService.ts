import mammoth from 'mammoth';
import { extractSkillsFromText } from './skillDictionary';

export interface ParsedCvData {
  name: string | null;
  email: string | null;
  phone: string | null;
  headline: string | null;
  education: string[];
  experience: string[];
  projects: string[];
  technicalSkills: string[];
  softSkills: string[];
  certifications: string[];
  links: {
    github: string | null;
    linkedin: string | null;
    portfolio: string | null;
  };
  languages: string[];
  estimatedYearsExperience: number | null;
}

export interface CvParseResult {
  extractedText: string;
  extractedData: ParsedCvData;
  extractionConfidence: number;
}

export async function extractTextFromBuffer(buffer: Buffer, fileType: string): Promise<string> {
  const ext = fileType.toLowerCase();
  if (ext === 'txt' || ext === 'text/plain') {
    return buffer.toString('utf8').trim();
  }
  if (ext === 'docx' || ext.includes('wordprocessingml')) {
    const res = await mammoth.extractRawText({ buffer });
    return (res.value || '').trim();
  }
  if (ext === 'pdf' || ext.includes('pdf')) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParseModule = require('pdf-parse');
    const parseFn =
      typeof pdfParseModule === 'function'
        ? pdfParseModule
        : pdfParseModule.default;
    if (typeof parseFn === 'function') {
      const data = await parseFn(buffer);
      return (data.text || '').trim();
    }
    if (typeof pdfParseModule.PDFParse === 'function') {
      const parser = new pdfParseModule.PDFParse({ data: buffer });
      const result = await parser.getText();
      return (result?.text || '').trim();
    }
    throw new Error('Unsupported pdf-parse module export');
  }
  throw new Error(`Unsupported CV file type: ${fileType}`);
}

function extractSectionLines(lines: string[], headings: string[], stopHeadings: string[]): string[] {
  const startIdx = lines.findIndex((line) => {
    const clean = line.toLowerCase().replace(/[:\-–]/g, '').trim();
    return headings.some((h) => clean === h || clean.startsWith(`${h} `));
  });
  if (startIdx === -1) return [];

  const collected: string[] = [];
  for (let i = startIdx + 1; i < lines.length && collected.length < 15; i++) {
    const clean = lines[i].toLowerCase().replace(/[:\-–]/g, '').trim();
    if (clean.length <= 40 && stopHeadings.some((s) => clean === s || clean.startsWith(`${s} `))) {
      break;
    }
    if (lines[i].trim().length > 2) {
      collected.push(lines[i].trim());
    }
  }
  return collected;
}

export function parseCvText(rawText: string): CvParseResult {
  const text = rawText.replace(/\r\n/g, '\n').trim();
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,5}/);
  const githubMatch = text.match(/https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i);
  const linkedinMatch = text.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
  const urlMatches = text.match(/https?:\/\/[^\s)]+/gi) || [];
  const portfolioUrl =
    urlMatches.find((u) => !/github\.com|linkedin\.com/i.test(u)) ?? null;

  const firstLine = lines[0] && lines[0].length <= 60 && !lines[0].includes('@') ? lines[0] : null;
  const secondLine =
    lines[1] && lines[1].length <= 100 && !lines[1].includes('@') && !/\d{4}/.test(lines[1])
      ? lines[1]
      : null;

  const stopHeadings = [
    'education',
    'academic',
    'experience',
    'work experience',
    'employment',
    'projects',
    'skills',
    'technical skills',
    'certifications',
    'certificates',
    'languages',
    'awards',
    'references',
    'summary',
  ];

  const education = extractSectionLines(lines, ['education', 'academic'], stopHeadings);
  const experience = extractSectionLines(
    lines,
    ['experience', 'work experience', 'employment', 'professional experience'],
    stopHeadings
  );
  const projects = extractSectionLines(lines, ['projects', 'key projects', 'academic projects'], stopHeadings);
  const certifications = extractSectionLines(lines, ['certifications', 'certificates', 'licenses'], stopHeadings);

  const skills = extractSkillsFromText(text);

  const knownLanguages = ['English', 'Bangla', 'Bengali', 'Hindi', 'Arabic', 'French', 'German', 'Spanish'];
  const languages = knownLanguages.filter((lang) => new RegExp(`\\b${lang}\\b`, 'i').test(text));

  const yearsMatch = text.match(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i);
  const estimatedYearsExperience = yearsMatch ? Number(yearsMatch[1]) : null;

  let signals = 0;
  if (emailMatch) signals += 1;
  if (firstLine) signals += 1;
  if (skills.technical.length > 0) signals += 2;
  if (education.length > 0) signals += 1;
  if (experience.length > 0 || projects.length > 0) signals += 2;
  if (text.length > 200) signals += 1;
  const extractionConfidence = Math.min(1, Number((signals / 8).toFixed(2)));

  return {
    extractedText: text,
    extractedData: {
      name: firstLine,
      email: emailMatch ? emailMatch[0] : null,
      phone: phoneMatch ? phoneMatch[0].trim() : null,
      headline: secondLine,
      education,
      experience,
      projects,
      technicalSkills: skills.technical,
      softSkills: skills.soft,
      certifications,
      links: {
        github: githubMatch ? githubMatch[0] : null,
        linkedin: linkedinMatch ? linkedinMatch[0] : null,
        portfolio: portfolioUrl,
      },
      languages,
      estimatedYearsExperience,
    },
    extractionConfidence,
  };
}
