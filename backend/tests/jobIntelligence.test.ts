import test from 'node:test';
import assert from 'node:assert/strict';
import { EligibilityStatus } from '@prisma/client';
import { parseCvText } from '../src/services/cvParsingService';
import { extractSkillsFromText, normalizeSkillName } from '../src/services/skillDictionary';
import { computeJobContentHash, normalizeExternalJob } from '../src/services/jobNormalizationService';
import { evaluateJobEligibility } from '../src/services/jobEligibilityService';
import { calculateJobMatch, computeAbsoluteTfIdfSimilarity } from '../src/services/jobMatchingService';
import { analyzeSkillGaps } from '../src/services/skillGapService';
import { generateEvidenceBasedCoverLetter } from '../src/services/coverLetterService';
import { analyzeBangladeshCircular, parseCircularDeadline } from '../src/services/banglaCircularService';

test('FR-04: CV text parsing extracts contact, skills, links, and confidence', () => {
  const sample = `
Nazmus Sakib
Full Stack Software Engineer
Email: sakib@example.com | Phone: +8801711000000
https://github.com/sakib-dev | https://linkedin.com/in/sakib-dev

Skills: TypeScript, React.js, Node.js, PostgreSQL Database, Docker
Experience:
Software Engineer at Acme (2 years of experience) building RESTful APIs.
Education:
B.Sc. in CSE, Dhaka University
Languages: English, Bangla
  `;
  const parsed = parseCvText(sample);
  assert.equal(parsed.extractedData.name, 'Nazmus Sakib');
  assert.equal(parsed.extractedData.email, 'sakib@example.com');
  assert.ok(parsed.extractedData.technicalSkills.includes('TypeScript'));
  assert.ok(parsed.extractedData.technicalSkills.includes('React'));
  assert.ok(parsed.extractedData.technicalSkills.includes('PostgreSQL'));
  assert.equal(parsed.extractedData.links.github, 'https://github.com/sakib-dev');
  assert.ok(parsed.extractionConfidence >= 0.75);
});

test('FR-16: Skill dictionary normalizes aliases and extracts canonical names', () => {
  assert.equal(normalizeSkillName('js'), 'JavaScript');
  assert.equal(normalizeSkillName('React.js'), 'React');
  assert.equal(normalizeSkillName('PostgreSQL Database'), 'PostgreSQL');
  assert.equal(normalizeSkillName('RESTful API'), 'REST API');
  const extracted = extractSkillsFromText('Built microservices with JS, React.js, and Postgres.');
  assert.ok(extracted.technical.includes('JavaScript'));
  assert.ok(extracted.technical.includes('React'));
  assert.ok(extracted.technical.includes('PostgreSQL'));
});

test('FR-10 & FR-11: Job normalization strips HTML and detects canonical duplicates', () => {
  const job1 = normalizeExternalJob({
    sourceName: 'Remotive',
    externalId: '101',
    title: 'Backend Engineer',
    company: 'TechCorp',
    description: '<p>We need <b>TypeScript</b> and <b>PostgreSQL</b> with 2+ years of experience.</p>',
    applicationUrl: 'https://techcorp.com/jobs/101/?utm_source=remotive',
  });
  const job2 = normalizeExternalJob({
    sourceName: 'Jobicy',
    externalId: '999',
    title: 'Backend Engineer',
    company: 'TechCorp',
    description: 'TypeScript & PostgreSQL role',
    applicationUrl: 'https://techcorp.com/jobs/101',
  });
  assert.ok(!job1.description.includes('<p>'));
  assert.equal(job1.minYearsExperience, 2);
  assert.equal(
    computeJobContentHash(job1.company, job1.title, job1.applicationUrl),
    computeJobContentHash(job2.company, job2.title, job2.applicationUrl)
  );
});

test('FR-13 & FR-14: Three-state eligibility never treats missing location as ELIGIBLE', () => {
  const missingLoc = evaluateJobEligibility(
    { currentCountry: 'Bangladesh', yearsOfExperience: 2 },
    { location: '', countryRestrictions: [], description: 'Remote developer' }
  );
  assert.equal(missingLoc.status, EligibilityStatus.UNKNOWN);

  const ineligible = evaluateJobEligibility(
    { currentCountry: 'Bangladesh', yearsOfExperience: 1 },
    {
      location: 'USA Only',
      countryRestrictions: ['United States'],
      minYearsExperience: 3,
      description: 'Must reside in US',
    }
  );
  assert.equal(ineligible.status, EligibilityStatus.INELIGIBLE);

  const eligible = evaluateJobEligibility(
    { currentCountry: 'Bangladesh', yearsOfExperience: 3 },
    {
      location: 'Worldwide',
      countryRestrictions: [],
      minYearsExperience: 2,
      description: 'Remote worldwide team',
    }
  );
  assert.equal(eligible.status, EligibilityStatus.ELIGIBLE);
});

test('FR-15 to FR-20 & Section 10.3: Matching weights learning skills lower and avoids batch-relative 100%', () => {
  const weakSim = computeAbsoluteTfIdfSimilarity('Python Flask', 'Rust Embedded Firmware Kernel');
  assert.ok(weakSim < 25, `Expected weak similarity < 25, got ${weakSim}`);

  const demoMatch = calculateJobMatch(
    {
      headline: 'TypeScript Backend Engineer',
      skills: [
        { name: 'TypeScript', status: 'DEMONSTRATED' },
        { name: 'PostgreSQL', status: 'DEMONSTRATED' },
      ],
      experienceItems: ['Backend Engineer at DevCo'],
      yearsOfExperience: 3,
      currentCountry: 'Bangladesh',
    },
    {
      id: 'j1',
      title: 'Backend Engineer',
      company: 'Acme',
      description: 'Looking for TypeScript and PostgreSQL backend engineer',
      location: 'Worldwide',
      requiredSkills: ['TypeScript', 'PostgreSQL'],
      preferredSkills: [],
      minYearsExperience: 2,
    }
  );

  const learningMatch = calculateJobMatch(
    {
      headline: 'TypeScript Backend Engineer',
      skills: [
        { name: 'TypeScript', status: 'LEARNING' },
        { name: 'PostgreSQL', status: 'LEARNING' },
      ],
      projectItems: ['Academic REST API project'],
      yearsOfExperience: 0,
      currentCountry: 'Bangladesh',
    },
    {
      id: 'j1',
      title: 'Backend Engineer',
      company: 'Acme',
      description: 'Looking for TypeScript and PostgreSQL backend engineer',
      location: 'Worldwide',
      requiredSkills: ['TypeScript', 'PostgreSQL'],
      preferredSkills: [],
      minYearsExperience: 2,
    }
  );

  assert.equal(demoMatch.skillScore, 100);
  assert.equal(learningMatch.skillScore, 50);
  assert.ok(demoMatch.totalScore > learningMatch.totalScore);
});

test('FR-22 to FR-24: Skill gap service prioritizes frequent mandatory missing skills', () => {
  const gaps = analyzeSkillGaps(
    [
      {
        jobTitle: 'Backend Engineer',
        totalScore: 70,
        missingSkills: [
          { name: 'Kubernetes', mandatory: true },
          { name: 'GraphQL', mandatory: false },
        ],
      },
      {
        jobTitle: 'Backend Engineer',
        totalScore: 65,
        missingSkills: [{ name: 'Kubernetes', mandatory: true }],
      },
    ],
    ['Backend Engineer']
  );
  assert.equal(gaps[0].skill, 'Kubernetes');
  assert.equal(gaps[0].priorityLabel, 'HIGH');
});

test('FR-25 & FR-26: Cover letter uses only verified candidate evidence', () => {
  const draft = generateEvidenceBasedCoverLetter({
    candidateName: 'Nazmus Sakib',
    candidateEmail: 'sakib@example.com',
    verifiedSkills: ['TypeScript', 'PostgreSQL'],
    experienceItems: ['Built REST APIs at Acme'],
    projectItems: ['Job Application Tracker'],
    jobTitle: 'Software Engineer',
    companyName: 'CloudScale',
    requiredSkills: ['TypeScript', 'Kubernetes'],
  });
  assert.ok(draft.content.includes('TypeScript'));
  assert.ok(!draft.content.includes('Kubernetes'));
  assert.ok(draft.evidenceReferences.length >= 2);
});

test('FR-30 to FR-33: Bangla and English deadline parsing works with Bangla numerals', () => {
  const bn = parseCircularDeadline('আবেদনের শেষ তারিখ: ০৬ জানুয়ারি ২০২৭');
  assert.ok(bn.deadline !== null);
  assert.equal(bn.deadline!.getUTCFullYear(), 2027);
  assert.equal(bn.deadline!.getUTCMonth(), 0);
  assert.equal(bn.deadline!.getUTCDate(), 6);
  assert.ok(bn.confidence >= 0.9);

  const en = analyzeBangladeshCircular(
    'Organization: Bangladesh Bank\nPosition: Assistant Director\nApplication Deadline: 06 January 2027'
  );
  assert.equal(en.suggestedTracker, 'BANK');
  assert.ok(en.deadline !== null);
});
