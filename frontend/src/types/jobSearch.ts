export type EligibilityStatus = 'ELIGIBLE' | 'INELIGIBLE' | 'UNKNOWN';
export type CvParsingStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type CoverLetterStatus = 'DRAFT' | 'APPROVED' | 'ARCHIVED';

export interface CandidateSkillItem {
  name: string;
  proficiency?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
  status: 'DEMONSTRATED' | 'LEARNING';
}

export interface CandidateProfile {
  id: string;
  userId: string;
  currentCountry: string | null;
  workAuthorization: string | null;
  educationSummary: string | null;
  experienceItems: string[];
  projectItems: string[];
  skillItems: CandidateSkillItem[];
  certifications: string[];
  languages: string[];
  preferredTitles: string[];
  preferredLocations: string[];
  preferredIndustries: string[];
  employmentTypes: string[];
  workMode: 'ANY' | 'REMOTE' | 'HYBRID' | 'ONSITE';
  minSalary: number | null;
  maxSalary: number | null;
  experienceLevel: string | null;
  yearsOfExperience: number | null;
  verifiedFields?: Record<string, boolean> | null;
}

export interface CandidateCV {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  versionNumber: number;
  extractedText: string | null;
  extractedData: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    headline?: string | null;
    education?: string[];
    experience?: string[];
    projects?: string[];
    technicalSkills?: string[];
    softSkills?: string[];
    certifications?: string[];
    links?: { github?: string | null; linkedin?: string | null; portfolio?: string | null };
    languages?: string[];
    estimatedYearsExperience?: number | null;
  } | null;
  parsingStatus: CvParsingStatus;
  parsingError: string | null;
  extractionConfidence: number | null;
  isActive: boolean;
  uploadedAt: string;
}

export interface DiscoveredJob {
  id: string;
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
  publishedAt: string | null;
  deadline: string | null;
  lastSyncedAt: string;
}

export interface JobMatchItem {
  id: string;
  jobId: string;
  cvId: string | null;
  totalScore: number;
  skillScore: number;
  relevanceScore: number;
  experienceScore: number;
  eligibilityStatus: EligibilityStatus;
  matchedSkills: { name: string; status: 'DEMONSTRATED' | 'LEARNING'; mandatory: boolean }[];
  missingSkills: { name: string; mandatory: boolean }[];
  explanation: {
    eligibilityReasons: string[];
    reasons: string[];
    mandatoryMissingSkills: string[];
  };
  algorithmVersion: string;
  calculatedAt: string;
  job: DiscoveredJob;
}

export interface SkillGapItem {
  skill: string;
  frequency: number;
  mandatoryCount: number;
  preferredCount: number;
  priorityScore: number;
  priorityLabel: 'HIGH' | 'MEDIUM' | 'LOW';
  recommendation: string;
}

export interface CoverLetterItem {
  id: string;
  jobId: string;
  cvId: string | null;
  title: string | null;
  content: string;
  evidenceReferences: { claim: string; source: string; detail: string }[];
  status: CoverLetterStatus;
  createdAt: string;
  updatedAt: string;
  job?: { id: string; title: string; company: string };
}

export interface SavedJobItem {
  id: string;
  jobId: string;
  linkedApplicationId: string | null;
  notes: string | null;
  savedAt: string;
  job: DiscoveredJob;
  linkedApplication?: {
    id: string;
    status: string;
    deadline: string;
    updatedAt: string;
  } | null;
}

export interface CircularAnalysisItem {
  id: string;
  rawText: string;
  sourceUrl: string | null;
  organization: string | null;
  position: string | null;
  educationReq: string | null;
  experienceReq: string | null;
  skills: string[];
  location: string | null;
  salary: string | null;
  applicationProcedure: string | null;
  applicationUrl: string | null;
  deadline: string | null;
  deadlineConfidence: number;
  deadlineConfirmed: boolean;
  suggestedTracker: string;
  createdAt: string;
}

export interface JobSourceStatusItem {
  sourceName: string;
  totalJobs: number;
  latestSync: {
    status: 'RUNNING' | 'SUCCESS' | 'FAILED';
    jobsCollected: number;
    errorMessage: string | null;
    startedAt: string;
    completedAt: string | null;
  } | null;
}

export interface JobSearchAnalyticsData {
  summary: {
    jobsDiscovered: number;
    newlyDiscovered24h: number;
    jobsSaved: number;
    jobsApplied: number;
    totalApplications: number;
    averageMatchScore: number;
  };
  bySource: { sourceName: string; count: number }[];
  byApplicationStatus: { status: string; count: number }[];
  skillDemandTrends: { skill: string; count: number }[];
  dailyReport: {
    newlyDiscovered24h: number;
    topMatches: JobMatchItem[];
    approachingDeadlinesCount: number;
    savedJobsCount: number;
  };
}
