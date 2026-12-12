'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  Eye,
  Factory,
  FileText,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Mail,
  MapPin,
  Pencil,
  Plane,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api, getApiErrorMessage } from '@/lib/api';
import { CountdownBadge } from '@/components/CountdownBadge';
import { ApplicationModal } from '@/components/ApplicationModal';
import { ApplicationDetailModal } from '@/components/ApplicationDetailModal';
import { GovtJobModal } from '@/components/GovtJobModal';
import { GovtJobDetailModal } from '@/components/GovtJobDetailModal';
import { UniversityJobModal } from '@/components/UniversityJobModal';
import { UniversityJobDetailModal } from '@/components/UniversityJobDetailModal';
import { BankJobModal } from '@/components/BankJobModal';
import { BankJobDetailModal } from '@/components/BankJobDetailModal';
import { NgoJobModal } from '@/components/NgoJobModal';
import { NgoJobDetailModal } from '@/components/NgoJobDetailModal';
import { CorporateJobModal } from '@/components/CorporateJobModal';
import { CorporateJobDetailModal } from '@/components/CorporateJobDetailModal';
import { DefenseJobModal } from '@/components/DefenseJobModal';
import { DefenseJobDetailModal } from '@/components/DefenseJobDetailModal';
import { HealthcareJobModal } from '@/components/HealthcareJobModal';
import { HealthcareJobDetailModal } from '@/components/HealthcareJobDetailModal';
import { RmgJobModal } from '@/components/RmgJobModal';
import { RmgJobDetailModal } from '@/components/RmgJobDetailModal';
import { AutonomousJobModal } from '@/components/AutonomousJobModal';
import { AutonomousJobDetailModal } from '@/components/AutonomousJobDetailModal';
import { MediaAviationJobModal } from '@/components/MediaAviationJobModal';
import { MediaAviationJobDetailModal } from '@/components/MediaAviationJobDetailModal';
import { ResearchAppModal } from '@/components/ResearchAppModal';
import { ResearchAppDetailModal } from '@/components/ResearchAppDetailModal';
import {
  Application,
  ApplicationStatus,
  AutonomousJobApplication,
  AutonomousJobStatus,
  BankJobApplication,
  BankJobStatus,
  CompanyTier,
  CorporateJobApplication,
  CorporateJobStatus,
  DefenseJobApplication,
  DefenseJobStatus,
  GovtJobApplication,
  GovtJobStatus,
  HealthcareJobApplication,
  HealthcareJobStatus,
  MediaAviationJobApplication,
  MediaAviationJobStatus,
  NgoJobApplication,
  NgoJobStatus,
  PublicOwnerProfile,
  ResearchAppStatus,
  ResearchApplication,
  RmgJobApplication,
  RmgJobStatus,
  ShareCategory,
  SharePermission,
  ShareScope,
  UniversityJobApplication,
  UniversityJobStatus,
} from '@/types';

interface SharedPayload {
  share: {
    id: string;
    token: string;
    title: string | null;
    category?: ShareCategory;
    scope: ShareScope;
    permission: SharePermission;
    createdAt: string;
  };
  owner: PublicOwnerProfile;
  applications: Application[];
  govtJobs?: GovtJobApplication[];
  universityJobs?: UniversityJobApplication[];
  bankJobs?: BankJobApplication[];
  ngoJobs?: NgoJobApplication[];
  corporateJobs?: CorporateJobApplication[];
  defenseJobs?: DefenseJobApplication[];
  healthcareJobs?: HealthcareJobApplication[];
  rmgJobs?: RmgJobApplication[];
  autonomousJobs?: AutonomousJobApplication[];
  mediaAviationJobs?: MediaAviationJobApplication[];
  researchApps?: ResearchApplication[];
}

const TIER_LABELS: Record<CompanyTier, { label: string; badge: string; accent: string }> = {
  TIER_1: {
    label: 'Tier 1',
    badge: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200',
    accent: 'from-indigo-500 to-violet-500',
  },
  TIER_2: {
    label: 'Tier 2',
    badge: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
    accent: 'from-sky-500 to-cyan-500',
  },
  TIER_3: {
    label: 'Tier 3',
    badge: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200',
    accent: 'from-slate-400 to-slate-500',
  },
};

const STATUS_OPTIONS: { value: ApplicationStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED', label: 'Applied', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'IN_PROGRESS', label: 'In Progress', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'PRELIMINARY_SCHEDULED', label: 'Schedule for Preliminary', pill: 'border-cyan-200 bg-cyan-50 text-cyan-700' },
  { value: 'WRITTEN_SCHEDULED', label: 'Schedule for Written', pill: 'border-violet-200 bg-violet-50 text-violet-700' },
  { value: 'INTERVIEW_SCHEDULED', label: 'Schedule for Interview', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
  { value: 'WITHDRAWN', label: 'Withdrawn', pill: 'border-zinc-200 bg-zinc-100 text-zinc-600' },
];

const GOVT_STATUS_OPTIONS: { value: GovtJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_FEE_PENDING', label: 'Applied (Fee Pending)', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'APPLIED_PAID', label: 'Applied & Paid', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'ADMIT_CARD_READY', label: 'Admit Card Ready', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'WRITTEN_EXAM', label: 'Written Exam', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'VIVA_SCHEDULED', label: 'Viva Scheduled', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'SELECTED', label: 'Selected', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const UNIV_STATUS_OPTIONS: { value: UniversityJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_HARDCOPY_PENDING', label: 'Applied (Hardcopy Pending)', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'APPLIED_SUBMITTED', label: 'Submitted (Complete)', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'SHORTLISTED', label: 'Shortlisted', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'DEMO_CLASS_OR_VIVA', label: 'Demo Class / Viva', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'SELECTED', label: 'Selected', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const BANK_STATUS_OPTIONS: { value: BankJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_FEE_PENDING', label: 'Applied (Fee Pending)', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'APPLIED_COMPLETE', label: 'Applied (Complete)', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'ADMIT_CARD_OPEN', label: 'Admit Card Window Open', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'WRITTEN_MCQ_SCHEDULED', label: 'MCQ / Written Scheduled', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'VIVA_SCHEDULED', label: 'Viva Scheduled', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'SELECTED', label: 'Selected', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const NGO_STATUS_OPTIONS: { value: NgoJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_SUBMITTED', label: 'Applied (Submitted)', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'SHORTLISTED', label: 'Shortlisted', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'WRITTEN_TEST_OR_ASSESSMENT', label: 'Written / Assessment', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'CBI_INTERVIEW_SCHEDULED', label: 'CBI Panel Interview', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'REFERENCE_SAFEGUARDING_CHECK', label: 'Reference & Safeguarding', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'SELECTED', label: 'Selected', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const CORP_STATUS_OPTIONS: { value: CorporateJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_ATS_SUBMITTED', label: 'Applied (ATS Submitted)', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'APTITUDE_OR_GAMIFIED_TEST', label: 'Aptitude / Gamified Test', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'VIDEO_INTERVIEW', label: 'Video Interview', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'ASSESSMENT_CENTER_CASE', label: 'Assessment Center / Case', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'PANEL_INTERVIEW', label: 'Panel / CBI Interview', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const DEF_STATUS_OPTIONS: { value: DefenseJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_FEE_PAID', label: 'Applied (Fee Paid)', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'PRELIMINARY_MEDICAL_OR_PET', label: 'Preliminary Medical / PET', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'WRITTEN_EXAM', label: 'Written Exam', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'ISSB_OR_PSYCH_TEST', label: 'ISSB / Psych Test', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'FINAL_MEDICAL_AND_VERIFICATION', label: 'Final Medical & Verification', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'SELECTED', label: 'Selected / Joining', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const HC_STATUS_OPTIONS: { value: HealthcareJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_CV_SUBMITTED', label: 'Applied / CV Submitted', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'WALK_IN_ATTENDED', label: 'Walk-In Attended', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'WRITTEN_TEST', label: 'Written Test', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'CLINICAL_OR_PANEL_VIVA', label: 'Clinical / Panel Viva', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'TRAINING_OR_PROBATION', label: 'Training / Probation', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const MA_STATUS_OPTIONS: { value: MediaAviationJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_PORTFOLIO_SENT', label: 'Applied / Portfolio Sent', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'GROOMING_OR_AUDITION', label: 'Grooming / Audition', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'PRACTICAL_OR_WRITTEN_TEST', label: 'Practical / Written Test', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'PANEL_VIVA', label: 'Panel Viva', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'MEDICAL_OR_SECURITY_CLEARANCE', label: 'Medical / Security Clearance', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const RESEARCH_STATUS_OPTIONS: { value: ResearchAppStatus; label: string; pill: string }[] = [
  { value: 'SHORTLISTED_EXPLORING', label: 'Shortlisted / Exploring', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'SUPERVISOR_OUTREACH', label: 'Supervisor Outreach', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'PROPOSAL_SOP_DRAFTING', label: 'Proposal / SOP / LORs', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'SUBMITTED', label: 'Submitted / Enrolled', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'INTERVIEW_OR_DEFENSE', label: 'PI Interview / Defense', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'DATA_OR_LAB_EXECUTION', label: 'Data / Lab Execution', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'OFFER_OR_COMPLETED', label: 'Offer / Completed', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED_OR_DROPPED', label: 'Rejected / Dropped', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const RMG_STATUS_OPTIONS: { value: RmgJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED', label: 'Applied', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'TECHNICAL_OR_APTITUDE_TEST', label: 'Technical / Aptitude Test', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'BUYER_OR_TECH_INTERVIEW', label: 'Buyer / Tech Interview', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'FACTORY_FLOOR_ASSESSMENT', label: 'Factory Floor Assessment', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'FINAL_HR_NEGOTIATION', label: 'Final HR Negotiation', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const AUTO_STATUS_OPTIONS: { value: AutonomousJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_FEE_PAID', label: 'Applied (Fee Paid)', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'PRELIMINARY_MCQ', label: 'Preliminary MCQ', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'WRITTEN_TECH_EXAM', label: 'Written / Tech Exam', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'VIVA_AND_NOC_CHECK', label: 'Viva & NOC Check', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'FINAL_MERIT_LIST', label: 'Final Merit List', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'OFFER_JOINED', label: 'Offer / Joined', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

function SharedApplicationsContent() {
  const params = useParams<{ token: string }>();
  const token = params?.token || '';
  const { user } = useAuth();

  const [data, setData] = useState<SharedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);

  const [selectedGovtJob, setSelectedGovtJob] = useState<GovtJobApplication | null>(null);
  const [govtModalOpen, setGovtModalOpen] = useState(false);
  const [editingGovtJob, setEditingGovtJob] = useState<GovtJobApplication | null>(null);

  const [selectedUnivJob, setSelectedUnivJob] = useState<UniversityJobApplication | null>(null);
  const [univModalOpen, setUnivModalOpen] = useState(false);
  const [editingUnivJob, setEditingUnivJob] = useState<UniversityJobApplication | null>(null);

  const [selectedBankJob, setSelectedBankJob] = useState<BankJobApplication | null>(null);
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBankJob, setEditingBankJob] = useState<BankJobApplication | null>(null);

  const [selectedNgoJob, setSelectedNgoJob] = useState<NgoJobApplication | null>(null);
  const [ngoModalOpen, setNgoModalOpen] = useState(false);
  const [editingNgoJob, setEditingNgoJob] = useState<NgoJobApplication | null>(null);

  const [selectedCorpJob, setSelectedCorpJob] = useState<CorporateJobApplication | null>(null);
  const [corpModalOpen, setCorpModalOpen] = useState(false);
  const [editingCorpJob, setEditingCorpJob] = useState<CorporateJobApplication | null>(null);

  const [selectedDefJob, setSelectedDefJob] = useState<DefenseJobApplication | null>(null);
  const [defModalOpen, setDefModalOpen] = useState(false);
  const [editingDefJob, setEditingDefJob] = useState<DefenseJobApplication | null>(null);

  const [selectedHcJob, setSelectedHcJob] = useState<HealthcareJobApplication | null>(null);
  const [hcModalOpen, setHcModalOpen] = useState(false);
  const [editingHcJob, setEditingHcJob] = useState<HealthcareJobApplication | null>(null);
  const [selectedRmgJob, setSelectedRmgJob] = useState<RmgJobApplication | null>(null);
  const [rmgModalOpen, setRmgModalOpen] = useState(false);
  const [editingRmgJob, setEditingRmgJob] = useState<RmgJobApplication | null>(null);
  const [selectedAutoJob, setSelectedAutoJob] = useState<AutonomousJobApplication | null>(null);
  const [autoModalOpen, setAutoModalOpen] = useState(false);
  const [editingAutoJob, setEditingAutoJob] = useState<AutonomousJobApplication | null>(null);
  const [selectedMaJob, setSelectedMaJob] = useState<MediaAviationJobApplication | null>(null);
  const [maModalOpen, setMaModalOpen] = useState(false);
  const [editingMaJob, setEditingMaJob] = useState<MediaAviationJobApplication | null>(null);
  const [selectedResApp, setSelectedResApp] = useState<ResearchApplication | null>(null);
  const [resModalOpen, setResModalOpen] = useState(false);
  const [editingResApp, setEditingResApp] = useState<ResearchApplication | null>(null);

  const loadShared = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.get(`/shares/public/${token}`);
      setData(res.data.data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load shared applications'));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadShared();
  }, [loadShared]);

  const canEdit = data?.share.permission === 'EDIT';
  const isGovt = data?.share.category === 'GOVT';
  const isUniv = data?.share.category === 'UNIVERSITY';
  const isBank = data?.share.category === 'BANK';
  const isNgo = data?.share.category === 'NGO';
  const isCorp = data?.share.category === 'CORPORATE';
  const isDef = data?.share.category === 'DEFENSE';
  const isHealthcare = data?.share.category === 'HEALTHCARE';
  const isRmg = data?.share.category === 'RMG';
  const isAuto = data?.share.category === 'AUTONOMOUS';
  const isMediaAviation = data?.share.category === 'MEDIA_AVIATION';
  const isResearch = data?.share.category === 'RESEARCH';
  const govtJobs = data?.govtJobs ?? [];
  const universityJobs = data?.universityJobs ?? [];
  const bankJobs = data?.bankJobs ?? [];
  const ngoJobs = data?.ngoJobs ?? [];
  const corporateJobs = data?.corporateJobs ?? [];
  const defenseJobs = data?.defenseJobs ?? [];
  const healthcareJobs = data?.healthcareJobs ?? [];

  const handleHcStatusChange = async (jobId: string, status: HealthcareJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/healthcare-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              healthcareJobs: (prev.healthcareJobs ?? []).map((j) =>
                j.id === jobId ? { ...j, status } : j
              ),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const mediaAviationJobs = data?.mediaAviationJobs ?? [];

  const handleMaStatusChange = async (jobId: string, status: MediaAviationJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/media-aviation-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              mediaAviationJobs: (prev.mediaAviationJobs ?? []).map((j) =>
                j.id === jobId ? { ...j, status } : j
              ),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const autonomousJobs = data?.autonomousJobs ?? [];
  const researchApps = data?.researchApps ?? [];

  const handleResStatusChange = async (appId: string, status: ResearchAppStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/research-apps/${appId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              researchApps: (prev.researchApps ?? []).map((a) =>
                a.id === appId ? { ...a, status } : a
              ),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteResApp = async (app: ResearchApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete "${app.projectTitle}" (${app.institutionName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/research-apps/${app.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              researchApps: (prev.researchApps ?? []).filter((a) => a.id !== app.id),
            }
          : prev
      );
      setNotice('Research / Thesis / PhD entry deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleAutoStatusChange = async (jobId: string, status: AutonomousJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/autonomous-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              autonomousJobs: (prev.autonomousJobs ?? []).map((j) =>
                j.id === jobId ? { ...j, status } : j
              ),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteHcJob = async (job: HealthcareJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.organizationName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/healthcare-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              healthcareJobs: (prev.healthcareJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteMaJob = async (job: MediaAviationJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.organizationName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/media-aviation-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              mediaAviationJobs: (prev.mediaAviationJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteAutoJob = async (job: AutonomousJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.organizationName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/autonomous-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              autonomousJobs: (prev.autonomousJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const rmgJobs = data?.rmgJobs ?? [];

  const handleRmgStatusChange = async (jobId: string, status: RmgJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/rmg-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              rmgJobs: (prev.rmgJobs ?? []).map((j) =>
                j.id === jobId ? { ...j, status } : j
              ),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteRmgJob = async (job: RmgJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.companyName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/rmg-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              rmgJobs: (prev.rmgJobs ?? []).filter((j) => j.id !== job.id),
              autonomousJobs: (prev.autonomousJobs ?? []).filter((j) => j.id !== job.id),
              mediaAviationJobs: (prev.mediaAviationJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDefStatusChange = async (jobId: string, status: DefenseJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/defense-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              defenseJobs: (prev.defenseJobs ?? []).map((j) =>
                j.id === jobId ? { ...j, status } : j
              ),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteDefJob = async (job: DefenseJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postOrCourseName} (${job.forceName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/defense-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              defenseJobs: (prev.defenseJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleCorpStatusChange = async (jobId: string, status: CorporateJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/corporate-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              corporateJobs: (prev.corporateJobs ?? []).map((j) =>
                j.id === jobId ? { ...j, status } : j
              ),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteCorpJob = async (job: CorporateJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.companyName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/corporate-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              corporateJobs: (prev.corporateJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleNgoStatusChange = async (jobId: string, status: NgoJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/ngo-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              ngoJobs: (prev.ngoJobs ?? []).map((j) => (j.id === jobId ? { ...j, status } : j)),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteNgoJob = async (job: NgoJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.organizationName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/ngo-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              ngoJobs: (prev.ngoJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleBankStatusChange = async (jobId: string, status: BankJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/bank-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              bankJobs: (prev.bankJobs ?? []).map((j) => (j.id === jobId ? { ...j, status } : j)),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteBankJob = async (job: BankJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.bankName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/bank-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              bankJobs: (prev.bankJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleUnivStatusChange = async (jobId: string, status: UniversityJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/university-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              universityJobs: (prev.universityJobs ?? []).map((j) =>
                j.id === jobId ? { ...j, status } : j
              ),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteUnivJob = async (job: UniversityJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.universityName})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/university-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              universityJobs: (prev.universityJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleGovtStatusChange = async (jobId: string, status: GovtJobStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/govt-jobs/${jobId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              govtJobs: (prev.govtJobs ?? []).map((j) => (j.id === jobId ? { ...j, status } : j)),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteGovtJob = async (job: GovtJobApplication) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete circular for ${job.postName} (${job.ministryOrDept})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/govt-jobs/${job.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              govtJobs: (prev.govtJobs ?? []).filter((j) => j.id !== job.id),
            }
          : prev
      );
      setNotice('Circular deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleStatusChange = async (appId: string, status: ApplicationStatus) => {
    if (!canEdit) return;
    try {
      await api.patch(`/shares/public/${token}/applications/${appId}`, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              applications: prev.applications.map((a) => (a.id === appId ? { ...a, status } : a)),
            }
          : prev
      );
      setNotice('Status updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (app: Application) => {
    if (!canEdit) return;
    if (!window.confirm(`Delete ${app.companyName} (${app.jobRole})?`)) return;
    try {
      await api.delete(`/shares/public/${token}/applications/${app.id}`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              applications: prev.applications.filter((a) => a.id !== app.id),
            }
          : prev
      );
      setNotice('Application deleted.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href={user ? '/dashboard' : '/'} className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Briefcase className="h-4 w-4" />
            </span>
            <span className="text-base tracking-tight">JobTrack</span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Link
                  href="/shared-with-me"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Shared With Me
                </Link>
                <Link
                  href="/applications"
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  My Workspace
                </Link>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Sign in to Connect
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : error && !data ? (
          <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs">
            <h1 className="text-lg font-semibold text-slate-900">Share Link Unavailable</h1>
            <p className="mt-2 text-sm text-red-600">{error}</p>
            <Link
              href="/"
              className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Go Home
            </Link>
          </div>
        ) : (
          data && (
            <>
              {/* Owner Profile Banner */}
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="h-24 sm:h-28 bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500" />
                <div className="px-4 pb-5 sm:px-6">
                  <div className="flex flex-wrap items-end justify-between gap-3 -mt-10 sm:-mt-12">
                    {data.owner.avatarUrl ? (
                      <img
                        src={data.owner.avatarUrl}
                        alt={data.owner.name}
                        className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-full border-4 border-white object-cover shadow-md bg-white"
                      />
                    ) : (
                      <div className="flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-full border-4 border-white bg-indigo-100 text-2xl font-bold text-indigo-700 shadow-md">
                        {data.owner.name.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {user && user.id !== data.owner.id && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          <UserCheck className="h-3.5 w-3.5" />
                          Connected
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                          canEdit
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                        }`}
                      >
                        {canEdit ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {canEdit ? 'Editor Access (Can Edit & Delete)' : 'Viewer Only (Read-Only)'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 min-w-0">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 break-words">
                      {data.owner.name}
                    </h1>
                    {data.owner.headline && (
                      <p className="mt-1 text-sm text-slate-600 break-words">
                        {data.owner.headline}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    {data.owner.locationName && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                        {data.owner.locationName}
                      </span>
                    )}
                    {data.owner.linkedinUrl && (
                      <a
                        href={data.owner.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                      >
                        LinkedIn <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {data.owner.githubUrl && (
                      <a
                        href={data.owner.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-slate-800 hover:underline"
                      >
                        GitHub <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {data.owner.portfolioUrl && (
                      <a
                        href={data.owner.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                      >
                        <Globe className="h-3 w-3" /> Portfolio <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </section>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {data.share.title ||
                      (isGovt
                        ? `${data.owner.name}'s Shared Govt Job Circulars`
                        : isUniv
                          ? `${data.owner.name}'s Shared University Job Circulars`
                          : isBank
                            ? `${data.owner.name}'s Shared Bank Job Circulars`
                            : isNgo
                              ? `${data.owner.name}'s Shared NGO/INGO Job Circulars`
                              : isCorp
                                ? `${data.owner.name}'s Shared Corporate/MNC Circulars`
                                : isDef
                                  ? `${data.owner.name}'s Shared Defense & Forces Circulars`
                                  : isHealthcare
                                    ? `${data.owner.name}'s Shared Healthcare & Pharma Circulars`
                                  : isRmg
                                    ? `${data.owner.name}'s Shared RMG & Textile Circulars`
                                  : isAuto
                                    ? `${data.owner.name}'s Shared Autonomous & Utility Circulars`
                                  : isMediaAviation
                                    ? `${data.owner.name}'s Shared Media, Aviation & Hotel Circulars`
                                  : isResearch
                                    ? `${data.owner.name}'s Shared Research, Thesis & PhD Tracker`
                                    : `${data.owner.name}'s Shared Job Applications`)}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isGovt
                      ? `Showing ${govtJobs.length} govt job circular(s)`
                      : isUniv
                        ? `Showing ${universityJobs.length} university job circular(s)`
                        : isBank
                          ? `Showing ${bankJobs.length} bank job circular(s)`
                          : isNgo
                            ? `Showing ${ngoJobs.length} NGO/INGO job circular(s)`
                            : isCorp
                              ? `Showing ${corporateJobs.length} corporate/MNC circular(s)`
                              : isDef
                                ? `Showing ${defenseJobs.length} defense/forces circular(s)`
                                : isHealthcare
                                  ? `Showing ${healthcareJobs.length} healthcare/pharma circular(s)`
                                : isRmg
                                  ? `Showing ${rmgJobs.length} RMG/Textile circular(s)`
                                : isAuto
                                  ? `Showing ${autonomousJobs.length} autonomous/utility circular(s)`
                                : isMediaAviation
                                  ? `Showing ${mediaAviationJobs.length} media/aviation/hotel circular(s)`
                                : isResearch
                                  ? `Showing ${researchApps.length} research/thesis/PhD entry(s)`
                                  : `Showing ${data.applications.length} application(s)`}
                  </p>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isGovt) {
                        setEditingGovtJob(null);
                        setGovtModalOpen(true);
                      } else if (isUniv) {
                        setEditingUnivJob(null);
                        setUnivModalOpen(true);
                      } else if (isBank) {
                        setEditingBankJob(null);
                        setBankModalOpen(true);
                      } else if (isNgo) {
                        setEditingNgoJob(null);
                        setNgoModalOpen(true);
                      } else if (isCorp) {
                        setEditingCorpJob(null);
                        setCorpModalOpen(true);
                      } else if (isDef) {
                        setEditingDefJob(null);
                        setDefModalOpen(true);
                      } else if (isHealthcare) {
                        setEditingHcJob(null);
                        setHcModalOpen(true);
                      } else if (isRmg) {
                        setEditingRmgJob(null);
                        setRmgModalOpen(true);
                      } else if (isAuto) {
                        setEditingAutoJob(null);
                        setAutoModalOpen(true);
                      } else if (isMediaAviation) {
                        setEditingMaJob(null);
                        setMaModalOpen(true);
                      } else if (isResearch) {
                        setEditingResApp(null);
                        setResModalOpen(true);
                      } else {
                        setEditingApp(null);
                        setModalOpen(true);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <Plus className="h-4 w-4" />
                    {isGovt || isUniv || isBank || isNgo || isCorp || isDef || isHealthcare || isRmg || isAuto || isMediaAviation || isResearch
                      ? 'Add Circular'
                      : 'Add Application'}
                  </button>
                )}
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              {notice && (
                <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  {notice}
                </div>
              )}

              {isHealthcare ? (
                healthcareJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No healthcare/pharma job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {healthcareJobs.map((job) => {
                      const statusInfo =
                        HC_STATUS_OPTIONS.find((s) => s.value === job.status) ?? HC_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'OFFER_RECEIVED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedHcJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 to-pink-600" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-rose-200">
                                  <Stethoscope className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-rose-700">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.organizationName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                                {job.sectorTrack.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleHcStatusChange(job.id, e.target.value as HealthcareJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {HC_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="truncate">
                                <span className="font-semibold">License:</span>{' '}
                                {job.licenseBody === 'NONE' ? 'None' : job.licenseBody.replaceAll('_', ' ')}
                              </div>
                              <div className="truncate">
                                <span className="font-semibold">Location:</span>{' '}
                                {job.workLocation || 'Location N/A'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalUrl ? (
                              <a
                                href={job.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingHcJob(job);
                                    setHcModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteHcJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isMediaAviation ? (
                mediaAviationJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No media, aviation or hospitality job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {mediaAviationJobs.map((job) => {
                      const statusInfo =
                        MA_STATUS_OPTIONS.find((s) => s.value === job.status) ?? MA_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'OFFER_RECEIVED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedMaJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-fuchsia-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-fuchsia-500 to-purple-600" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200">
                                  <Plane className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-fuchsia-700">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.organizationName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-fuchsia-50 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-800">
                                {job.sector.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleMaStatusChange(job.id, e.target.value as MediaAviationJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {MA_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="truncate">
                                <span className="font-semibold">Mode:</span>{' '}
                                {job.hiringMode.replaceAll('_', ' ')}
                              </div>
                              <div className="truncate">
                                <span className="font-semibold">Base:</span>{' '}
                                {job.workLocation || 'Location N/A'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalUrl ? (
                              <a
                                href={job.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingMaJob(job);
                                    setMaModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteMaJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isResearch ? (
                researchApps.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No research, thesis, or PhD entries in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {researchApps.map((app) => {
                      const statusInfo =
                        RESEARCH_STATUS_OPTIONS.find((s) => s.value === app.status) ??
                        RESEARCH_STATUS_OPTIONS[0];
                      const isTerminal =
                        app.status === 'OFFER_OR_COMPLETED' || app.status === 'REJECTED_OR_DROPPED';

                      return (
                        <article
                          key={app.id}
                          onClick={() => setSelectedResApp(app)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 to-violet-600" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
                                  <FlaskConical className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-indigo-700">
                                    {app.projectTitle}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {app.institutionName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                                {app.track.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${app.projectTitle}`}
                                    value={app.status}
                                    onChange={(e) =>
                                      handleResStatusChange(app.id, e.target.value as ResearchAppStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {RESEARCH_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={app.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="truncate">
                                <span className="font-semibold">Supervisor:</span>{' '}
                                {app.supervisorName || 'TBD'} ({app.outreachStatus.replaceAll('_', ' ')})
                              </div>
                              <div className="truncate">
                                <span className="font-semibold">Funding:</span>{' '}
                                {app.stipendOrGrant || app.fundingType.replaceAll('_', ' ')}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Deadline: {new Date(app.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {app.portalUrl ? (
                              <a
                                href={app.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Open Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${app.projectTitle}`}
                                  onClick={() => {
                                    setEditingResApp(app);
                                    setResModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${app.projectTitle}`}
                                  onClick={() => handleDeleteResApp(app)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isAuto ? (
                autonomousJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No autonomous/utility job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {autonomousJobs.map((job) => {
                      const statusInfo =
                        AUTO_STATUS_OPTIONS.find((s) => s.value === job.status) ?? AUTO_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'OFFER_JOINED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedAutoJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500 to-teal-600" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200">
                                  <Zap className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-cyan-700">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.organizationName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-semibold text-cyan-800">
                                {job.examAuthority.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleAutoStatusChange(job.id, e.target.value as AutonomousJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {AUTO_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="truncate">
                                <span className="font-semibold">Tenure:</span>{' '}
                                {job.appointmentType.replaceAll('_', ' ')}
                              </div>
                              <div className="truncate">
                                <span className="font-semibold">Min CGPA:</span>{' '}
                                {job.minCgpaRule || 'As per circular'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalUrl ? (
                              <a
                                href={job.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingAutoJob(job);
                                    setAutoModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteAutoJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isRmg ? (
                rmgJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No RMG/Textile job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {rmgJobs.map((job) => {
                      const statusInfo =
                        RMG_STATUS_OPTIONS.find((s) => s.value === job.status) ?? RMG_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'OFFER_RECEIVED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedRmgJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 to-amber-600" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700 ring-1 ring-orange-200">
                                  <Factory className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-orange-700">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.companyName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                                {job.productCategory.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleRmgStatusChange(job.id, e.target.value as RmgJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {RMG_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="truncate">
                                <span className="font-semibold">Type:</span>{' '}
                                {job.employerType.replaceAll('_', ' ')}
                              </div>
                              <div className="truncate">
                                <span className="font-semibold">Zone:</span>{' '}
                                {job.industrialZone || 'Location N/A'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalUrl ? (
                              <a
                                href={job.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingRmgJob(job);
                                    setRmgModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteRmgJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isDef ? (
                defenseJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No defense/forces job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {defenseJobs.map((job) => {
                      const statusInfo =
                        DEF_STATUS_OPTIONS.find((s) => s.value === job.status) ?? DEF_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedDefJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 to-slate-700" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                                  <Shield className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-emerald-700">
                                    {job.postOrCourseName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.forceName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                {job.entryLevel.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postOrCourseName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleDefStatusChange(job.id, e.target.value as DefenseJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {DEF_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="truncate">
                                <span className="font-semibold">Age:</span>{' '}
                                {job.ageBracket || 'As per circular'}
                              </div>
                              <div className="truncate">
                                <span className="font-semibold">Height:</span>{' '}
                                {job.heightReq || 'As per circular'}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalUrl ? (
                              <a
                                href={job.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postOrCourseName}`}
                                  onClick={() => {
                                    setEditingDefJob(job);
                                    setDefModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postOrCourseName}`}
                                  onClick={() => handleDeleteDefJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isCorp ? (
                corporateJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No corporate/MNC job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {corporateJobs.map((job) => {
                      const statusInfo =
                        CORP_STATUS_OPTIONS.find((s) => s.value === job.status) ?? CORP_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'OFFER_RECEIVED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedCorpJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-sky-500 to-blue-500" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
                                  <Briefcase className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-sky-700">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.companyName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                                {job.companyType.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleCorpStatusChange(job.id, e.target.value as CorporateJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {CORP_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="flex items-center gap-1.5">
                                <Banknote className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                <span className="truncate">{job.salaryPackage || 'Negotiable'}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span className="truncate">
                                  {job.workLocation || 'Location N/A'}
                                  {job.businessUnitSbu ? ` • ${job.businessUnitSbu}` : ''}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalUrl ? (
                              <a
                                href={job.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingCorpJob(job);
                                    setCorpModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteCorpJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isNgo ? (
                ngoJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No NGO/INGO/UN job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {ngoJobs.map((job) => {
                      const statusInfo =
                        NGO_STATUS_OPTIONS.find((s) => s.value === job.status) ?? NGO_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedNgoJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 to-cyan-500" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                                  <Globe className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-teal-700">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.organizationName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                                {job.orgType.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleNgoStatusChange(job.id, e.target.value as NgoJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {NGO_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="flex items-center gap-1.5">
                                <Banknote className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                <span className="truncate">{job.salaryOrBand || 'Band / Salary N/A'}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span className="truncate">
                                  {job.dutyStation || 'Duty station N/A'}
                                  {job.donorName ? ` • ${job.donorName}` : ''}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalOrEmail ? (
                              <a
                                href={
                                  job.portalOrEmail.includes('@') && !job.portalOrEmail.startsWith('http')
                                    ? `mailto:${job.portalOrEmail}`
                                    : job.portalOrEmail
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply / Email <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingNgoJob(job);
                                    setNgoModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteNgoJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isBank ? (
                bankJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No bank job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {bankJobs.map((job) => {
                      const statusInfo =
                        BANK_STATUS_OPTIONS.find((s) => s.value === job.status) ?? BANK_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedBankJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 to-orange-500" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                                  <Landmark className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-amber-700">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.bankName}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                                {job.bankCategory.replaceAll('_', ' ')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleBankStatusChange(job.id, e.target.value as BankJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {BANK_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="flex items-center gap-1.5">
                                <Banknote className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                <span className="truncate">
                                  {job.salaryOrGrade || 'Salary N/A'} • Fee: {job.feeAmount || 'Free'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span className="truncate">
                                  {job.postingScope || 'Anywhere in Bangladesh'}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalUrl ? (
                              <a
                                href={job.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingBankJob(job);
                                    setBankModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteBankJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isUniv ? (
                universityJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No university job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {universityJobs.map((job) => {
                      const statusInfo =
                        UNIV_STATUS_OPTIONS.find((s) => s.value === job.status) ?? UNIV_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedUnivJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-violet-500 to-fuchsia-500" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-200">
                                  <GraduationCap className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-violet-700">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.universityName}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  job.sector === 'PUBLIC'
                                    ? 'bg-violet-50 text-violet-700'
                                    : 'bg-sky-50 text-sky-700'
                                }`}
                              >
                                {job.sector === 'PUBLIC' ? 'Public' : 'Private'}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleUnivStatusChange(job.id, e.target.value as UniversityJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {UNIV_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="flex items-center gap-1.5">
                                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span className="truncate">
                                  {job.submissionMode.replaceAll('_', ' ')}
                                  {job.hardcopySets ? ` • ${job.hardcopySets} sets` : ''}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Banknote className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                <span className="truncate">{job.payScaleOrSalary || 'Pay scale N/A'}</span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalOrEmail ? (
                              <a
                                href={
                                  job.portalOrEmail.includes('@') && !job.portalOrEmail.startsWith('http')
                                    ? `mailto:${job.portalOrEmail}`
                                    : job.portalOrEmail
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply / Email <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Click card for details</span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingUnivJob(job);
                                    setUnivModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteUnivJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : isGovt ? (
                govtJobs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                    No govt job circulars in this shared list yet.
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {govtJobs.map((job) => {
                      const statusInfo =
                        GOVT_STATUS_OPTIONS.find((s) => s.value === job.status) ?? GOVT_STATUS_OPTIONS[0];
                      const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

                      return (
                        <article
                          key={job.id}
                          onClick={() => setSelectedGovtJob(job)}
                          className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg"
                        >
                          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 to-teal-500" />

                          <div className="flex flex-1 flex-col p-5 space-y-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                                  <Landmark className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-indigo-600">
                                    {job.postName}
                                  </h3>
                                  <p className="truncate text-xs font-medium text-slate-600">
                                    {job.ministryOrDept}
                                  </p>
                                </div>
                              </div>
                              {job.grade && (
                                <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                                  {job.grade}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {job.authenticity.status === 'VERIFIED' ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                  <ShieldCheck className="h-3.5 w-3.5" /> Verified Official
                                </span>
                              ) : job.authenticity.status === 'WARNING' ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                                  <ShieldAlert className="h-3.5 w-3.5" /> Check Authenticity
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                                  <AlertTriangle className="h-3.5 w-3.5" /> Needs Verification
                                </span>
                              )}
                              <CountdownBadge
                                deadline={job.closingDate}
                                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                              />
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              {canEdit ? (
                                <div onClick={(e) => e.stopPropagation()}>
                                  <select
                                    aria-label={`Status for ${job.postName}`}
                                    value={job.status}
                                    onChange={(e) =>
                                      handleGovtStatusChange(job.id, e.target.value as GovtJobStatus)
                                    }
                                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                  >
                                    {GOVT_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ) : (
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                  {statusInfo.label}
                                </span>
                              )}
                              {job.vacancies != null && (
                                <span className="text-xs font-medium text-slate-600">
                                  {job.vacancies} vacanc{job.vacancies === 1 ? 'y' : 'ies'}
                                </span>
                              )}
                            </div>

                            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span className="truncate">
                                  <strong>Districts:</strong> {job.eligibleDistricts || 'All Districts'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Banknote className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span className="truncate">
                                  <strong>Fee:</strong> {job.feeAmount || 'N/A'}{' '}
                                  {job.paymentMethod ? `(${job.paymentMethod})` : ''}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Closing: {new Date(job.closingDate).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-2.5"
                          >
                            {job.portalUrl ? (
                              <a
                                href={job.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {job.applicationMode === 'OFFLINE_POST' ? 'Offline Post' : 'No portal URL'}
                              </span>
                            )}

                            {canEdit && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${job.postName}`}
                                  onClick={() => {
                                    setEditingGovtJob(job);
                                    setGovtModalOpen(true);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${job.postName}`}
                                  onClick={() => handleDeleteGovtJob(job)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : data.applications.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
                  No applications in this shared list yet.
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {data.applications.map((app) => {
                    const tierInfo = TIER_LABELS[app.tier];
                    const statusInfo =
                      STATUS_OPTIONS.find((s) => s.value === app.status) ?? STATUS_OPTIONS[0];

                    return (
                      <article
                        key={app.id}
                        onClick={() => setSelectedApp(app)}
                        className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg"
                      >
                        <div className={`h-1.5 w-full bg-gradient-to-r ${tierInfo.accent}`} />

                        <div className="flex flex-1 flex-col p-5 space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700 ring-1 ring-indigo-100">
                                {app.companyName.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-indigo-600">
                                  {app.companyName}
                                </h3>
                                <p className="truncate text-sm font-medium text-slate-600">{app.jobRole}</p>
                              </div>
                            </div>

                            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tierInfo.badge}`}>
                              {tierInfo.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {canEdit ? (
                              <div onClick={(e) => e.stopPropagation()}>
                                <select
                                  aria-label={`Status for ${app.companyName}`}
                                  value={app.status}
                                  onChange={(e) =>
                                    handleStatusChange(app.id, e.target.value as ApplicationStatus)
                                  }
                                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                                >
                                  {STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}>
                                {statusInfo.label}
                              </span>
                            )}

                            <CountdownBadge deadline={app.deadline} status={app.status} />
                          </div>

                          <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs space-y-2">
                            <div className="flex items-start gap-1.5 text-slate-700">
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500 mt-0.5" />
                              <span className="line-clamp-2">
                                <strong className="font-semibold text-slate-800">Action:</strong>{' '}
                                {app.action || 'No next action set'}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 border-t border-slate-200/70 pt-2 text-[11px]">
                              <div className="flex items-center gap-1 text-slate-600 min-w-0">
                                <Banknote className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                <span className="truncate font-medium text-slate-800">
                                  {app.salaryRange || 'Salary: N/A'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-slate-600 min-w-0">
                                <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                                <span className="truncate">
                                  {app.approxJoiningDate && new Date(app.approxJoiningDate).getFullYear() > 1971
                                    ? `Join: ${new Date(app.approxJoiningDate).toLocaleDateString()}`
                                    : 'Join: N/A'}
                                </span>
                              </div>
                            </div>

                            {app.hrContact && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="flex items-center gap-1.5 text-[11px] text-slate-600"
                              >
                                <Mail className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                                <a
                                  href={`mailto:${app.hrContact}`}
                                  className="truncate font-medium text-indigo-600 hover:underline"
                                >
                                  {app.hrContact}
                                </a>
                              </div>
                            )}

                            {app.jobDescription && (
                              <div className="flex items-start gap-1.5 border-t border-slate-200/70 pt-2 text-[11px] text-slate-500">
                                <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" />
                                <p className="line-clamp-2">{app.jobDescription}</p>
                              </div>
                            )}

                            <p className="text-[11px] text-slate-400">
                              Deadline: {new Date(app.deadline).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3"
                        >
                          {app.jobPostLink ? (
                            <a
                              href={app.jobPostLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                            >
                              Job Link
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedApp(app)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600"
                            >
                              View details
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}

                          {canEdit && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Edit ${app.companyName}`}
                                onClick={() => {
                                  setEditingApp(app);
                                  setModalOpen(true);
                                }}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${app.companyName}`}
                                onClick={() => handleDelete(app)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )
        )}
      </main>

      <ApplicationDetailModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onEdit={(app) => {
          if (!canEdit) return;
          setEditingApp(app);
          setModalOpen(true);
        }}
        onDelete={(app) => {
          if (!canEdit) return;
          handleDelete(app);
        }}
      />

      <GovtJobDetailModal
        job={selectedGovtJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedGovtJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingGovtJob(job);
          setGovtModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteGovtJob(job);
        }}
      />

      {canEdit && !isGovt && (
        <ApplicationModal
          open={modalOpen}
          initial={editingApp}
          shareToken={token}
          onClose={() => setModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      {canEdit && isGovt && (
        <GovtJobModal
          open={govtModalOpen}
          initial={editingGovtJob}
          shareToken={token}
          onClose={() => setGovtModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <UniversityJobDetailModal
        job={selectedUnivJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedUnivJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingUnivJob(job);
          setUnivModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteUnivJob(job);
        }}
      />

      {canEdit && isUniv && (
        <UniversityJobModal
          open={univModalOpen}
          initial={editingUnivJob}
          shareToken={token}
          onClose={() => setUnivModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <BankJobDetailModal
        job={selectedBankJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedBankJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingBankJob(job);
          setBankModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteBankJob(job);
        }}
      />

      {canEdit && isBank && (
        <BankJobModal
          open={bankModalOpen}
          initial={editingBankJob}
          shareToken={token}
          onClose={() => setBankModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <NgoJobDetailModal
        job={selectedNgoJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedNgoJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingNgoJob(job);
          setNgoModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteNgoJob(job);
        }}
      />

      {canEdit && isNgo && (
        <NgoJobModal
          open={ngoModalOpen}
          initial={editingNgoJob}
          shareToken={token}
          onClose={() => setNgoModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <CorporateJobDetailModal
        job={selectedCorpJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedCorpJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingCorpJob(job);
          setCorpModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteCorpJob(job);
        }}
      />

      {canEdit && isCorp && (
        <CorporateJobModal
          open={corpModalOpen}
          initial={editingCorpJob}
          shareToken={token}
          onClose={() => setCorpModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <DefenseJobDetailModal
        job={selectedDefJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedDefJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingDefJob(job);
          setDefModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteDefJob(job);
        }}
      />

      {canEdit && isDef && (
        <DefenseJobModal
          open={defModalOpen}
          initial={editingDefJob}
          shareToken={token}
          onClose={() => setDefModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <HealthcareJobDetailModal
        job={selectedHcJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedHcJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingHcJob(job);
          setHcModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteHcJob(job);
        }}
      />

      {canEdit && isHealthcare && (
        <HealthcareJobModal
          open={hcModalOpen}
          initial={editingHcJob}
          shareToken={token}
          onClose={() => setHcModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <RmgJobDetailModal
        job={selectedRmgJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedRmgJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingRmgJob(job);
          setRmgModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteRmgJob(job);
        }}
      />

      {canEdit && isRmg && (
        <RmgJobModal
          open={rmgModalOpen}
          initial={editingRmgJob}
          shareToken={token}
          onClose={() => setRmgModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <AutonomousJobDetailModal
        job={selectedAutoJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedAutoJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingAutoJob(job);
          setAutoModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteAutoJob(job);
        }}
      />

      {canEdit && isAuto && (
        <AutonomousJobModal
          open={autoModalOpen}
          initial={editingAutoJob}
          shareToken={token}
          onClose={() => setAutoModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <MediaAviationJobDetailModal
        job={selectedMaJob}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedMaJob(null)}
        onEdit={(job) => {
          if (!canEdit) return;
          setEditingMaJob(job);
          setMaModalOpen(true);
        }}
        onDelete={(job) => {
          if (!canEdit) return;
          handleDeleteMaJob(job);
        }}
      />

      {canEdit && isMediaAviation && (
        <MediaAviationJobModal
          open={maModalOpen}
          initial={editingMaJob}
          shareToken={token}
          onClose={() => setMaModalOpen(false)}
          onSaved={loadShared}
        />
      )}

      <ResearchAppDetailModal
        app={selectedResApp}
        canEdit={Boolean(canEdit)}
        onClose={() => setSelectedResApp(null)}
        onEdit={(app) => {
          if (!canEdit) return;
          setEditingResApp(app);
          setResModalOpen(true);
        }}
        onDelete={(app) => {
          if (!canEdit) return;
          handleDeleteResApp(app);
        }}
      />

      {canEdit && isResearch && (
        <ResearchAppModal
          open={resModalOpen}
          initial={editingResApp}
          shareToken={token}
          onClose={() => setResModalOpen(false)}
          onSaved={loadShared}
        />
      )}
    </div>
  );
}

export default function SharedApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading shared applications...
        </div>
      }
    >
      <SharedApplicationsContent />
    </Suspense>
  );
}
