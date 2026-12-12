export type RoleName = 'USER' | 'ADMIN' | 'SUPER_ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';
export type CompanyTier = 'TIER_1' | 'TIER_2' | 'TIER_3';
export type ApplicationStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED'
  | 'IN_PROGRESS'
  | 'PRELIMINARY_SCHEDULED'
  | 'WRITTEN_SCHEDULED'
  | 'INTERVIEW_SCHEDULED'
  | 'OFFER_RECEIVED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  status: UserStatus;
  isEmailVerified: boolean;
  emailRemindersOptIn: boolean;
  reminderLeadMinutes?: number;
  aiOptIn: boolean;
  avatarUrl?: string | null;
  headline?: string | null;
  bio?: string | null;
  phone?: string | null;
  skills?: string[];
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  experienceSummary?: string | null;
  locationName?: string | null;
  locationLat?: number | null;
  locationLng?: number | null;
  enabledTrackers?: ShareCategory[];
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface Application {
  id: string;
  userId: string;
  companyName: string;
  tier: CompanyTier;
  jobRole: string;
  deadline: string;
  status: ApplicationStatus;
  jobPostLink: string | null;
  hrContact: string | null;
  jobDescription: string | null;
  approxJoiningDate: string | null;
  scheduledStageDate?: string | null;
  salaryRange: string | null;
  feedback: string | null;
  action: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
}

export interface DashboardSummary {
  counters: {
    total: number;
    appliedOrInProgress: number;
    interviewsScheduled: number;
    offersReceived: number;
    rejected: number;
    withdrawn: number;
    overdue: number;
  };
  upcomingDeadlines7Days: Application[];
  upcomingNotApplied7Days?: Application[];
  upcomingScheduled7Days?: Application[];
  urgentReminders48Hours: Application[];
  charts: {
    byStatus: { status: ApplicationStatus; count: number }[];
    byMonth: { month: string; count: number }[];
  };
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ActivityLog {
  id: string;
  userId: string;
  actionType: string;
  entity: string;
  ipAddress: string | null;
  metadata: Record<string, unknown> | null;
  timestamp: string;
}

export interface AuditLog {
  id: string;
  adminId: string | null;
  action: string;
  targetId: string;
  details: Record<string, unknown> | null;
  timestamp: string;
  admin?: {
    id: string;
    name: string;
    email: string;
    role: RoleName;
  } | null;
}

export interface SystemSettings {
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  sessionIdleTimeoutMinutes: number;
  requireEmailVerification: boolean;
}

export type ShareScope = 'ALL' | 'SELECTED';
export type SharePermission = 'VIEW' | 'EDIT';
export type ShareCategory =
  | 'TECH'
  | 'GOVT'
  | 'UNIVERSITY'
  | 'BANK'
  | 'NGO'
  | 'CORPORATE'
  | 'DEFENSE'
  | 'HEALTHCARE'
  | 'RMG'
  | 'AUTONOMOUS'
  | 'MEDIA_AVIATION'
  | 'RESEARCH';

export interface PublicOwnerProfile {
  id: string;
  name: string;
  avatarUrl?: string | null;
  headline?: string | null;
  bio?: string | null;
  skills?: string[];
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  locationName?: string | null;
}

export interface ShareLinkItem {
  id: string;
  token: string;
  title: string | null;
  category?: ShareCategory;
  scope: ShareScope;
  permission: SharePermission;
  isActive: boolean;
  visitCount?: number;
  createdAt: string;
  _count?: {
    applications: number;
    govtJobs?: number;
    universityJobs?: number;
    bankJobs?: number;
    ngoJobs?: number;
    corporateJobs?: number;
    defenseJobs?: number;
    healthcareJobs?: number;
    rmgJobs?: number;
    autonomousJobs?: number;
    mediaAviationJobs?: number;
    researchApps?: number;
    connections: number;
  };
}

export interface ShareConnectionItem {
  id: string;
  createdAt: string;
  lastAccessedAt: string;
  visitCount?: number;
  owner: PublicOwnerProfile;
  shareLink: {
    id: string;
    token: string;
    title: string | null;
    category?: ShareCategory;
    scope: ShareScope;
    permission: SharePermission;
    visitCount?: number;
    createdAt: string;
    _count?: {
      applications: number;
      govtJobs?: number;
      universityJobs?: number;
      bankJobs?: number;
      ngoJobs?: number;
      corporateJobs?: number;
      defenseJobs?: number;
      healthcareJobs?: number;
      rmgJobs?: number;
      autonomousJobs?: number;
      mediaAviationJobs?: number;
      researchApps?: number;
    };
  };
}

export interface ConnectedViewerItem {
  id: string;
  createdAt: string;
  lastAccessedAt: string;
  visitCount: number;
  viewer: PublicOwnerProfile;
  shareLink: {
    id: string;
    token: string;
    title: string | null;
    category?: ShareCategory;
    scope: ShareScope;
    permission: SharePermission;
    visitCount: number;
    createdAt: string;
  };
}

export type GovtApplicationMode = 'ONLINE_TELETALK' | 'ONLINE_GOV_PORTAL' | 'OFFLINE_POST' | 'OTHER';
export type GovtJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_FEE_PENDING'
  | 'APPLIED_PAID'
  | 'ADMIT_CARD_READY'
  | 'WRITTEN_EXAM'
  | 'VIVA_SCHEDULED'
  | 'SELECTED'
  | 'REJECTED';

export interface GovtAuthenticityReport {
  status: 'VERIFIED' | 'UNVERIFIED' | 'WARNING';
  hasMemoNumber: boolean;
  isOfficialPortalDomain: boolean | null;
  warnings: string[];
}

export interface GovtJobApplication {
  id: string;
  userId: string;
  ministryOrDept: string;
  postName: string;
  grade: string | null;
  vacancies: number | null;
  educationReq: string | null;
  experienceSkills: string | null;
  ageLimit: string | null;
  ageCutoffDate: string | null;
  eligibleDistricts: string | null;
  quotaRules: string | null;
  startDate: string | null;
  closingDate: string;
  portalUrl: string | null;
  applicationMode: GovtApplicationMode;
  feeAmount: string | null;
  paymentMethod: string | null;
  feePaymentDeadline: string | null;
  docSpecs: string | null;
  memoNumber: string | null;
  circularDate: string | null;
  circularPdfUrl: string | null;
  status: GovtJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  authenticity: GovtAuthenticityReport;
}

export type UniversitySector = 'PUBLIC' | 'PRIVATE';
export type UniversityPostType =
  | 'PERMANENT'
  | 'CONTRACTUAL'
  | 'AD_HOC'
  | 'TEMPORARY'
  | 'LEAVE_VACANCY';
export type UniversitySubmissionMode =
  | 'ONLINE_ONLY'
  | 'HARDCOPY_ONLY'
  | 'ONLINE_AND_HARDCOPY'
  | 'EMAIL';
export type UniversityJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_HARDCOPY_PENDING'
  | 'APPLIED_SUBMITTED'
  | 'SHORTLISTED'
  | 'DEMO_CLASS_OR_VIVA'
  | 'SELECTED'
  | 'REJECTED';

export interface UniversityComplianceFlags {
  requiresHardcopy: boolean;
  thirdDivisionBan: boolean;
  prescribedFormRequired: boolean;
  nocRequired: boolean;
  reminders: string[];
}

export interface UniversityJobApplication {
  id: string;
  userId: string;
  universityName: string;
  sector: UniversitySector;
  postName: string;
  department: string | null;
  faculty: string | null;
  campusLocation: string | null;
  postType: UniversityPostType;
  payScaleOrSalary: string | null;
  degreeSubjectAlignment: string | null;
  minCgpaRules: string | null;
  thirdDivisionBan: boolean;
  publicationsReq: string | null;
  experienceReq: string | null;
  submissionMode: UniversitySubmissionMode;
  hardcopySets: number | null;
  prescribedFormRequired: boolean;
  prescribedFormUrl: string | null;
  enclosuresChecklist: string | null;
  nocRequired: boolean;
  portalOrEmail: string | null;
  circularUrl: string | null;
  memoOrRefNumber: string | null;
  closingDate: string;
  hardcopyDeadline: string | null;
  feeAmount: string | null;
  paymentMethod: string | null;
  status: UniversityJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: UniversityComplianceFlags;
}

export type BankCategory =
  | 'GOVT_BSC'
  | 'PRIVATE_COMMERCIAL'
  | 'ISLAMIC'
  | 'FOREIGN'
  | 'SPECIALIZED_GOVT';

export type BankCareerTrack =
  | 'MTO_PO'
  | 'OFFICER_GENERAL'
  | 'CASH_TRACK'
  | 'IT_SPECIALIZED'
  | 'SALES_AGENT_SME';

export type BankJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_FEE_PENDING'
  | 'APPLIED_COMPLETE'
  | 'ADMIT_CARD_OPEN'
  | 'WRITTEN_MCQ_SCHEDULED'
  | 'VIVA_SCHEDULED'
  | 'SELECTED'
  | 'REJECTED';

export interface BankComplianceFlags {
  isBbCentralized: boolean;
  thirdDivisionBan: boolean;
  hasServiceBond: boolean;
  cleanCibRequired: boolean;
  reminders: string[];
}

export interface BankJobApplication {
  id: string;
  userId: string;
  bankName: string;
  bankCategory: BankCategory;
  postName: string;
  careerTrack: BankCareerTrack;
  isPermanent: boolean;
  salaryOrGrade: string | null;
  postingScope: string | null;
  minDegreeAndSubject: string | null;
  minCgpaRules: string | null;
  thirdDivisionBan: boolean;
  resultCutoffDate: string | null;
  ageLimit: string | null;
  ageCutoffDate: string | null;
  serviceBondDetails: string | null;
  portalUrl: string | null;
  bbJobId: string | null;
  bbCvIdRequired: boolean;
  feeAmount: string | null;
  paymentMethod: string | null;
  admitCardWindow: string | null;
  cleanCibRequired: boolean;
  extraRequirements: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: BankJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: BankComplianceFlags;
}

export type NgoOrgType = 'LOCAL_NGO' | 'INGO' | 'UN_AGENCY' | 'DONOR_AGENCY';
export type NgoContractType =
  | 'FIXED_TERM_PROJECT'
  | 'CORE_REGULAR'
  | 'EMERGENCY_RESPONSE'
  | 'CONSULTANCY';
export type NgoJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_SUBMITTED'
  | 'SHORTLISTED'
  | 'WRITTEN_TEST_OR_ASSESSMENT'
  | 'CBI_INTERVIEW_SCHEDULED'
  | 'REFERENCE_SAFEGUARDING_CHECK'
  | 'SELECTED'
  | 'REJECTED';

export interface NgoComplianceFlags {
  isRollingBasis: boolean;
  isEmergencyResponse: boolean;
  motorcycleLicenseRequired: boolean;
  safeguardingPseahRequired: boolean;
  reminders: string[];
}

export interface NgoJobApplication {
  id: string;
  userId: string;
  organizationName: string;
  orgType: NgoOrgType;
  postName: string;
  contractType: NgoContractType;
  contractDuration: string | null;
  renewableOnFunding: boolean;
  projectName: string | null;
  donorName: string | null;
  dutyStation: string | null;
  travelPercentage: string | null;
  motorcycleLicenseRequired: boolean;
  thematicArea: string | null;
  experienceYears: string | null;
  languageAndDialect: string | null;
  digitalTools: string | null;
  salaryOrBand: string | null;
  benefitsSummary: string | null;
  nationalityRule: string | null;
  isRollingBasis: boolean;
  applicationFormat: string | null;
  safeguardingPseahRequired: boolean;
  diversityNote: string | null;
  ageLimit: string | null;
  portalOrEmail: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: NgoJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: NgoComplianceFlags;
}

export type CorporateCompanyType =
  | 'MNC'
  | 'LOCAL_CONGLOMERATE'
  | 'FMCG'
  | 'THIRD_PARTY_AGENCY';

export type CorporateRoleTrack =
  | 'MANAGEMENT_TRAINEE'
  | 'TERRITORY_SALES_TSO'
  | 'FUNCTIONAL_EXECUTIVE'
  | 'FACTORY_SUPPLY_CHAIN'
  | 'THIRD_PARTY_PAYROLL';

export type CorporateJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_ATS_SUBMITTED'
  | 'APTITUDE_OR_GAMIFIED_TEST'
  | 'VIDEO_INTERVIEW'
  | 'ASSESSMENT_CENTER_CASE'
  | 'PANEL_INTERVIEW'
  | 'OFFER_RECEIVED'
  | 'REJECTED';

export interface CorporateComplianceFlags {
  isThirdPartyPayroll: boolean;
  isManagementTrainee: boolean;
  usesGlobalAts: boolean;
  hasServiceBond: boolean;
  reminders: string[];
}

export interface CorporateJobApplication {
  id: string;
  userId: string;
  companyName: string;
  companyType: CorporateCompanyType;
  postName: string;
  roleTrack: CorporateRoleTrack;
  directEmployer: string | null;
  isThirdPartyPayroll: boolean;
  businessUnitSbu: string | null;
  workLocation: string | null;
  workweekSchedule: string | null;
  degreeAndCgpaReq: string | null;
  technicalTools: string | null;
  ageAndExpWindow: string | null;
  salaryPackage: string | null;
  benefitsSummary: string | null;
  salesKpisAndProbation: string | null;
  serviceBondOrNotice: string | null;
  atsPortalType: string | null;
  assessmentStages: string | null;
  portalUrl: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: CorporateJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: CorporateComplianceFlags;
}

export type DefenseForceBranch =
  | 'ARMY'
  | 'NAVY'
  | 'AIR_FORCE'
  | 'BGB'
  | 'COAST_GUARD'
  | 'ANSAR_VDP'
  | 'POLICE'
  | 'FIRE_SERVICE';

export type DefenseEntryLevel =
  | 'COMMISSIONED_OFFICER'
  | 'SPECIAL_COMMISSION_DSSC'
  | 'SI_SERGEANT'
  | 'SOLDIER_SAINIK_CONSTABLE';

export type DefenseJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_FEE_PAID'
  | 'PRELIMINARY_MEDICAL_OR_PET'
  | 'WRITTEN_EXAM'
  | 'ISSB_OR_PSYCH_TEST'
  | 'FINAL_MEDICAL_AND_VERIFICATION'
  | 'SELECTED'
  | 'REJECTED';

export interface DefenseComplianceFlags {
  requiresIssb: boolean;
  requiresDistrictReporting: boolean;
  drivingLicenseRequired: boolean;
  strictUnmarried: boolean;
  reminders: string[];
}

export interface DefenseJobApplication {
  id: string;
  userId: string;
  forceName: string;
  forceBranch: DefenseForceBranch;
  postOrCourseName: string;
  entryLevel: DefenseEntryLevel;
  heightReq: string | null;
  chestReq: string | null;
  weightBmiRule: string | null;
  eyesightAndMedical: string | null;
  ageBracket: string | null;
  ageCutoffDate: string | null;
  maritalStatusRule: string | null;
  citizenshipRule: string | null;
  educationGpaReq: string | null;
  drivingLicenseRequired: boolean;
  permanentDistrict: string | null;
  reportingDateTime: string | null;
  reportingVenue: string | null;
  selectionStages: string | null;
  feeAmount: string | null;
  paymentMethod: string | null;
  requiredDocuments: string | null;
  portalUrl: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: DefenseJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: DefenseComplianceFlags;
}

export type HealthcareSectorTrack =
  | 'PHARMA_SALES_MPO'
  | 'PHARMA_PLANT_QA_QC'
  | 'PHARMA_CORPORATE_PMD'
  | 'HOSPITAL_DOCTOR'
  | 'HOSPITAL_NURSE_MIDWIFE'
  | 'DIAGNOSTIC_LAB_TECH';

export type HealthcareLicenseBody =
  | 'NONE'
  | 'BMDC'
  | 'BNMC'
  | 'PCB_GRADE_A'
  | 'STATE_MEDICAL_FACULTY';

export type HealthcareHiringMode =
  | 'WALK_IN_INTERVIEW'
  | 'ONLINE_PORTAL'
  | 'CV_DROP_OR_EMAIL'
  | 'HARDCOPY_POSTAL';

export type HealthcareJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_CV_SUBMITTED'
  | 'WALK_IN_ATTENDED'
  | 'WRITTEN_TEST'
  | 'CLINICAL_OR_PANEL_VIVA'
  | 'TRAINING_OR_PROBATION'
  | 'OFFER_RECEIVED'
  | 'REJECTED';

export interface HealthcareComplianceFlags {
  requiresStatutoryLicense: boolean;
  isWalkInInterview: boolean;
  requiresGmpCompliance: boolean;
  motorcycleLicenseReq: boolean;
  reminders: string[];
}

export interface HealthcareJobApplication {
  id: string;
  userId: string;
  organizationName: string;
  postName: string;
  sectorTrack: HealthcareSectorTrack;
  licenseBody: HealthcareLicenseBody;
  licenseRegType: string | null;
  degreeSubjectReq: string | null;
  postgradQualification: string | null;
  cgpaOrAgeRule: string | null;
  gmpAuditCompliance: string | null;
  postingLocationType: string | null;
  workLocation: string | null;
  transportProvided: boolean;
  shiftRosterRule: string | null;
  motorcycleLicenseReq: boolean;
  hiringMode: HealthcareHiringMode;
  walkInDateTime: string | null;
  walkInVenue: string | null;
  trainingDurationRule: string | null;
  salaryPackage: string | null;
  requiredDocuments: string | null;
  portalUrl: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: HealthcareJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: HealthcareComplianceFlags;
}

export type MediaAviationSector =
  | 'AVIATION'
  | 'MEDIA_BROADCAST'
  | 'HOSPITALITY_TOURISM';

export type MediaAviationHiringMode =
  | 'WALK_IN_GROOMING_SCREENING'
  | 'AUDITION_OR_SCREEN_TEST'
  | 'PORTFOLIO_AND_WRITTEN'
  | 'ONLINE_PORTAL';

export type MediaAviationJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_PORTFOLIO_SENT'
  | 'GROOMING_OR_AUDITION'
  | 'PRACTICAL_OR_WRITTEN_TEST'
  | 'PANEL_VIVA'
  | 'MEDICAL_OR_SECURITY_CLEARANCE'
  | 'OFFER_RECEIVED'
  | 'REJECTED';

export interface MediaAviationComplianceFlags {
  requiresCaabLicense: boolean;
  requiresPortfolioOrShowreel: boolean;
  isWalkInOrAudition: boolean;
  hasGroomingOrPhysicalRule: boolean;
  reminders: string[];
}

export interface MediaAviationJobApplication {
  id: string;
  userId: string;
  organizationName: string;
  postName: string;
  sector: MediaAviationSector;
  departmentOrRoleTrack: string | null;
  caabLicenseOrMedical: string | null;
  physicalGroomingRule: string | null;
  ageAndMaritalRule: string | null;
  serviceBondRule: string | null;
  portfolioOrShowreelReq: string | null;
  beatOrSoftwareSkills: string | null;
  shiftRosterRule: string | null;
  compensationBreakdown: string | null;
  hiringMode: MediaAviationHiringMode;
  auditionOrWalkInDateTime: string | null;
  auditionOrWalkInVenue: string | null;
  workLocation: string | null;
  portalUrl: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: MediaAviationJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: MediaAviationComplianceFlags;
}

export type AutonomousBodyType =
  | 'POWER_UTILITY'
  | 'OIL_GAS_MINERAL'
  | 'WATER_TELECOM_AVIATION'
  | 'REGULATORY_INVESTMENT_RESEARCH';

export type AutonomousAppointmentType =
  | 'PERMANENT_REVENUE'
  | 'CONTRACTUAL_RENEWABLE'
  | 'PROJECT_ADHOC';

export type AutonomousExamAuthority =
  | 'BUET'
  | 'IBA_DU'
  | 'MIST'
  | 'OWN_BOARD'
  | 'TELETALK_OR_OTHER';

export type AutonomousJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED_FEE_PAID'
  | 'PRELIMINARY_MCQ'
  | 'WRITTEN_TECH_EXAM'
  | 'VIVA_AND_NOC_CHECK'
  | 'FINAL_MERIT_LIST'
  | 'OFFER_JOINED'
  | 'REJECTED';

export interface AutonomousComplianceFlags {
  isContractual: boolean;
  outsourcedExam: boolean;
  strictCgpaOrAccreditation: boolean;
  nocRequired: boolean;
  reminders: string[];
}

export interface AutonomousJobApplication {
  id: string;
  userId: string;
  organizationName: string;
  postName: string;
  bodyType: AutonomousBodyType;
  appointmentType: AutonomousAppointmentType;
  contractDurationRule: string | null;
  payScaleType: string | null;
  minCgpaRule: string | null;
  degreeAccreditationRule: string | null;
  examAuthority: AutonomousExamAuthority;
  examPattern: string | null;
  applicationFee: string | null;
  ageLimitRule: string | null;
  districtQuotaRule: string | null;
  nocRequired: boolean;
  portalUrl: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: AutonomousJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: AutonomousComplianceFlags;
}

export type RmgEmployerType =
  | 'COMPOSITE_FACTORY'
  | 'BUYING_HOUSE_LIAISON'
  | 'TEXTILE_MILL'
  | 'ACCESSORIES_TRIM';

export type RmgProductCategory =
  | 'KNITWEAR'
  | 'WOVEN'
  | 'SWEATER_FLAT_KNIT'
  | 'TEXTILE_DYEING_FINISHING'
  | 'MULTI_CATEGORY';

export type RmgDepartment =
  | 'MERCHANDISING'
  | 'IE_AND_PRODUCTION'
  | 'QA_QC_GPQ'
  | 'COMPLIANCE_HR_SUSTAINABILITY'
  | 'COMMERCIAL_LC_SUPPLY_CHAIN'
  | 'TEXTILE_DYEING_KNITTING'
  | 'MANAGEMENT_TRAINEE';

export type RmgJobStatus =
  | 'NOT_APPLIED_YET'
  | 'APPLIED'
  | 'TECHNICAL_OR_APTITUDE_TEST'
  | 'BUYER_OR_TECH_INTERVIEW'
  | 'FACTORY_FLOOR_ASSESSMENT'
  | 'FINAL_HR_NEGOTIATION'
  | 'OFFER_RECEIVED'
  | 'REJECTED';

export interface RmgComplianceFlags {
  isFactoryFloorRole: boolean;
  isSixDayWorkweek: boolean;
  requiresBuyerExperience: boolean;
  requiresAuditStandards: boolean;
  reminders: string[];
}

export interface RmgJobApplication {
  id: string;
  userId: string;
  companyName: string;
  postName: string;
  employerType: RmgEmployerType;
  productCategory: RmgProductCategory;
  department: RmgDepartment;
  buyerPortfolio: string | null;
  technicalSkills: string | null;
  auditStandards: string | null;
  degreeAlignment: string | null;
  ageOrBondRule: string | null;
  industrialZone: string | null;
  workweekRule: string | null;
  transportOrFoodFacility: boolean;
  shiftOrPeakHours: string | null;
  salaryPackage: string | null;
  portalUrl: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: RmgJobStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: RmgComplianceFlags;
}

export type ResearchTrack =
  | 'PHD_APPLICATION'
  | 'MASTERS_THESIS'
  | 'UNDERGRAD_THESIS'
  | 'RESEARCH_PROJECT'
  | 'POSTDOC_FELLOWSHIP';

export type ResearchFundingType =
  | 'FULLY_FUNDED_GRA_TA'
  | 'FELLOWSHIP_SCHOLARSHIP'
  | 'UNIVERSITY_GRANT'
  | 'SELF_FUNDED_OR_UNPAID'
  | 'CONFERENCE_TRAVEL_GRANT';

export type ResearchOutreachStatus =
  | 'NOT_CONTACTED'
  | 'EMAIL_SENT'
  | 'FOLLOW_UP_SENT'
  | 'POSITIVE_REPLY'
  | 'SUPERVISOR_CONFIRMED'
  | 'NO_VACANCY_OR_DECLINED';

export type ResearchAppStatus =
  | 'SHORTLISTED_EXPLORING'
  | 'SUPERVISOR_OUTREACH'
  | 'PROPOSAL_SOP_DRAFTING'
  | 'SUBMITTED'
  | 'INTERVIEW_OR_DEFENSE'
  | 'DATA_OR_LAB_EXECUTION'
  | 'OFFER_OR_COMPLETED'
  | 'REJECTED_OR_DROPPED';

export interface ResearchComplianceFlags {
  needsSupervisorOutreach: boolean;
  isFundedTrack: boolean;
  requiresEthicsOrIrb: boolean;
  hasPendingSopOrLor: boolean;
  reminders: string[];
}

export interface ResearchApplication {
  id: string;
  userId: string;
  institutionName: string;
  projectTitle: string;
  track: ResearchTrack;
  researchArea: string | null;
  supervisorName: string | null;
  supervisorEmail: string | null;
  outreachStatus: ResearchOutreachStatus;
  fundingType: ResearchFundingType;
  stipendOrGrant: string | null;
  proposalOrSopStatus: string | null;
  lorStatus: string | null;
  testScoresReq: string | null;
  methodologyOrTools: string | null;
  ethicsOrIrbReq: boolean;
  feeWaiverOrFee: string | null;
  countryOrLocation: string | null;
  portalUrl: string | null;
  circularUrl: string | null;
  closingDate: string;
  status: ResearchAppStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
  msRemaining: number;
  compliance: ResearchComplianceFlags;
}
