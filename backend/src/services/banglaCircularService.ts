import { extractSkillsFromText } from './skillDictionary';

const BANGLA_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const BANGLA_MONTHS: Record<string, number> = {
  'জানুয়ারি': 0,
  'জানুয়ারি': 0,
  'জানুয়ারী': 0,
  'ফেব্রুয়ারি': 1,
  'ফেব্রুয়ারি': 1,
  'মার্চ': 2,
  'এপ্রিল': 3,
  'মে': 4,
  'জুন': 5,
  'জুলাই': 6,
  'আগস্ট': 7,
  'সেপ্টেম্বর': 8,
  'অক্টোবর': 9,
  'নভেম্বর': 10,
  'ডিসেম্বর': 11,
};

const ENGLISH_MONTHS: Record<string, number> = {
  january: 0, jan: 0,
  february: 1, feb: 1,
  march: 2, mar: 2,
  april: 3, apr: 3,
  may: 4,
  june: 5, jun: 5,
  july: 6, jul: 6,
  august: 7, aug: 7,
  september: 8, sep: 8, sept: 8,
  october: 9, oct: 9,
  november: 10, nov: 10,
  december: 11, dec: 11,
};

export function normalizeBanglaDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => BANGLA_DIGITS[ch] ?? ch);
}

export function parseCircularDeadline(text: string): {
  deadline: Date | null;
  confidence: number;
  matchedText: string | null;
} {
  const normalized = normalizeBanglaDigits(text);

  // 1. Bangla month format: e.g. "06 জানুয়ারি 2027"
  const bnMonthNames = Object.keys(BANGLA_MONTHS).join('|');
  const bnRegex = new RegExp(`(\\d{1,2})\\s+(${bnMonthNames})[,\\s]+(\\d{4})`, 'i');
  const bnMatch = normalized.match(bnRegex);
  if (bnMatch) {
    const day = Number(bnMatch[1]);
    const month = BANGLA_MONTHS[bnMatch[2]];
    const year = Number(bnMatch[3]);
    if (month !== undefined && day >= 1 && day <= 31 && year >= 2020 && year <= 2100) {
      return {
        deadline: new Date(Date.UTC(year, month, day, 17, 59, 0)),
        confidence: 0.92,
        matchedText: bnMatch[0],
      };
    }
  }

  // 2. English month format: e.g. "06 January 2027" or "January 6, 2027"
  const enMonthNames = Object.keys(ENGLISH_MONTHS).join('|');
  const enDmy = new RegExp(`(\\d{1,2})\\s+(${enMonthNames})[,\\s]+(\\d{4})`, 'i');
  const enDmyMatch = normalized.match(enDmy);
  if (enDmyMatch) {
    const day = Number(enDmyMatch[1]);
    const month = ENGLISH_MONTHS[enDmyMatch[2].toLowerCase()];
    const year = Number(enDmyMatch[3]);
    if (month !== undefined && day >= 1 && day <= 31) {
      return {
        deadline: new Date(Date.UTC(year, month, day, 17, 59, 0)),
        confidence: 0.9,
        matchedText: enDmyMatch[0],
      };
    }
  }

  const enMdy = new RegExp(`(${enMonthNames})\\s+(\\d{1,2})[,\\s]+(\\d{4})`, 'i');
  const enMdyMatch = normalized.match(enMdy);
  if (enMdyMatch) {
    const month = ENGLISH_MONTHS[enMdyMatch[1].toLowerCase()];
    const day = Number(enMdyMatch[2]);
    const year = Number(enMdyMatch[3]);
    if (month !== undefined && day >= 1 && day <= 31) {
      return {
        deadline: new Date(Date.UTC(year, month, day, 17, 59, 0)),
        confidence: 0.9,
        matchedText: enMdyMatch[0],
      };
    }
  }

  // 3. Numeric DD/MM/YYYY or DD-MM-YYYY
  const numericMatch = normalized.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/);
  if (numericMatch) {
    const day = Number(numericMatch[1]);
    const month = Number(numericMatch[2]) - 1;
    const year = Number(numericMatch[3]);
    if (month >= 0 && month <= 11 && day >= 1 && day <= 31) {
      return {
        deadline: new Date(Date.UTC(year, month, day, 17, 59, 0)),
        confidence: 0.65,
        matchedText: numericMatch[0],
      };
    }
  }

  return { deadline: null, confidence: 0, matchedText: null };
}

export interface ParsedBangladeshCircular {
  organization: string | null;
  position: string | null;
  educationReq: string | null;
  experienceReq: string | null;
  skills: string[];
  location: string | null;
  salary: string | null;
  applicationProcedure: string | null;
  applicationUrl: string | null;
  deadline: Date | null;
  deadlineConfidence: number;
  suggestedTracker: string;
}

function matchLineValue(text: string, labels: string[]): string | null {
  for (const label of labels) {
    const regex = new RegExp(`(?:^|\\n)\\s*${label}\\s*[:\\-–]\\s*(.+)`, 'i');
    const m = text.match(regex);
    if (m && m[1]) return m[1].trim();
  }
  return null;
}

export function analyzeBangladeshCircular(rawText: string, sourceUrl?: string | null): ParsedBangladeshCircular {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const rawOrg =
    matchLineValue(rawText, ['organization', 'company', 'ministry', 'bank', 'university', 'প্রতিষ্ঠান']) ??
    lines[0] ??
    null;
  const organization = rawOrg ? rawOrg.slice(0, 120).trim() : null;

  const rawPos =
    matchLineValue(rawText, ['position', 'post', 'job title', 'role', 'designation', 'পদের নাম']) ??
    lines[1] ??
    null;
  const position = rawPos ? rawPos.slice(0, 120).trim() : null;

  const educationReq = matchLineValue(rawText, ['education', 'educational qualification', 'qualification', 'শিক্ষাগত যোগ্যতা']);
  const experienceReq = matchLineValue(rawText, ['experience', 'অভিজ্ঞতা']);
  const location = matchLineValue(rawText, ['location', 'job location', 'posting', 'কর্মস্থল']);
  const salary = matchLineValue(rawText, ['salary', 'pay scale', 'grade', 'বেতন']);
  const applicationProcedure = matchLineValue(rawText, [
    'how to apply',
    'application procedure',
    'apply',
    'আবেদন প্রক্রিয়া',
  ]);

  const urlMatch = rawText.match(/https?:\/\/[^\s)]+/i);
  const applicationUrl = urlMatch?.[0] ?? sourceUrl ?? null;

  const deadlineInfo = parseCircularDeadline(rawText);
  const skills = extractSkillsFromText(rawText).technical;

  const lower = rawText.toLowerCase();
  let suggestedTracker = 'TECH';
  if (/bcs|psc|teletalk|ministry|directorate|মন্ত্রণালয়|সরকারি/.test(lower)) {
    suggestedTracker = 'GOVT';
  } else if (/bank|bb\.org\.bd|sonali|janata|brac bank|dutch-bangla/.test(lower)) {
    suggestedTracker = 'BANK';
  } else if (/university|lecturer|professor|vc|বিশ্ববিদ্যালয়/.test(lower)) {
    suggestedTracker = 'UNIVERSITY';
  } else if (/phd|thesis|fellowship|research/.test(lower)) {
    suggestedTracker = 'RESEARCH';
  } else if (/ngo|ingo|undp|unicef|brac|save the children/.test(lower)) {
    suggestedTracker = 'NGO';
  }

  return {
    organization,
    position,
    educationReq,
    experienceReq,
    skills,
    location,
    salary,
    applicationProcedure,
    applicationUrl,
    deadline: deadlineInfo.deadline,
    deadlineConfidence: deadlineInfo.confidence,
    suggestedTracker,
  };
}
