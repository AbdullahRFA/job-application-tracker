'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  Building,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Factory,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Plane,
  Plus,
  Search,
  Shield,
  Sparkles,
  Stethoscope,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/components/AppShell';
import { CountdownBadge } from '@/components/CountdownBadge';
import { ApplicationModal } from '@/components/ApplicationModal';
import { GovtJobModal } from '@/components/GovtJobModal';
import { UniversityJobModal } from '@/components/UniversityJobModal';
import { BankJobModal } from '@/components/BankJobModal';
import { NgoJobModal } from '@/components/NgoJobModal';
import { CorporateJobModal } from '@/components/CorporateJobModal';
import { DefenseJobModal } from '@/components/DefenseJobModal';
import { HealthcareJobModal } from '@/components/HealthcareJobModal';
import { RmgJobModal } from '@/components/RmgJobModal';
import { AutonomousJobModal } from '@/components/AutonomousJobModal';
import { MediaAviationJobModal } from '@/components/MediaAviationJobModal';
import { ResearchAppModal } from '@/components/ResearchAppModal';
import { api, getApiErrorMessage } from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import { useAuth } from '@/context/AuthContext';
import { isTrackerEnabled } from '@/lib/trackers';
import { DashboardSummary } from '@/types';

const STATUS_LABELS: Record<string, string> = {
  NOT_APPLIED_YET: 'Not Applied',
  APPLIED: 'Applied',
  IN_PROGRESS: 'In Progress',
  PRELIMINARY_SCHEDULED: 'Preliminary',
  WRITTEN_SCHEDULED: 'Written',
  INTERVIEW_SCHEDULED: 'Interview',
  OFFER_RECEIVED: 'Offer',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
};

const SCHEDULED_STAGE_BADGE: Record<string, { label: string; classes: string }> = {
  PRELIMINARY_SCHEDULED: {
    label: 'Preliminary',
    classes: 'bg-cyan-50 text-cyan-700 ring-1 ring-inset ring-cyan-200',
  },
  WRITTEN_SCHEDULED: {
    label: 'Written Exam',
    classes: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200',
  },
  INTERVIEW_SCHEDULED: {
    label: 'Interview',
    classes: 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-200',
  },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [govtModalOpen, setGovtModalOpen] = useState(false);
  const [univModalOpen, setUnivModalOpen] = useState(false);
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [ngoModalOpen, setNgoModalOpen] = useState(false);
  const [corpModalOpen, setCorpModalOpen] = useState(false);
  const [defModalOpen, setDefModalOpen] = useState(false);
  const [hcModalOpen, setHcModalOpen] = useState(false);
  const [rmgModalOpen, setRmgModalOpen] = useState(false);
  const [autoModalOpen, setAutoModalOpen] = useState(false);
  const [maModalOpen, setMaModalOpen] = useState(false);
  const [resModalOpen, setResModalOpen] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setViewMenuOpen(false);
        setAddMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      const res = await api.get('/dashboard/summary');
      setSummary(res.data.data);
      setCached('dashboard_summary', res.data.data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const cachedSummary = getCached<DashboardSummary>('dashboard_summary');
    if (cachedSummary) {
      setSummary(cachedSummary);
      setLoading(false);
    }
    loadSummary();
  }, [loadSummary]);

  const cards = summary
    ? [
        {
          label: 'Total Applications',
          value: summary.counters.total,
          icon: Briefcase,
          color: 'text-indigo-600 bg-indigo-50',
        },
        {
          label: 'Applied / In Progress',
          value: summary.counters.appliedOrInProgress,
          icon: CalendarClock,
          color: 'text-sky-600 bg-sky-50',
        },
        {
          label: 'Interviews Scheduled',
          value: summary.counters.interviewsScheduled,
          icon: Bell,
          color: 'text-amber-600 bg-amber-50',
        },
        {
          label: 'Offers Received',
          value: summary.counters.offersReceived,
          icon: CheckCircle2,
          color: 'text-emerald-600 bg-emerald-50',
        },
        {
          label: 'Rejected',
          value: summary.counters.rejected,
          icon: XCircle,
          color: 'text-rose-600 bg-rose-50',
        },
      ]
    : [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-sm text-slate-600">
              Your job search metrics, upcoming deadlines, and application trends.
            </p>
          </div>
          <div ref={actionMenuRef} className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <button
                type="button"
                aria-expanded={viewMenuOpen}
                onClick={() => {
                  setViewMenuOpen((prev) => !prev);
                  setAddMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                View All Applications
                <ChevronDown className="h-4 w-4 text-slate-500" />
              </button>
              {viewMenuOpen && (
                <div className="absolute left-0 sm:left-auto sm:right-0 z-20 mt-2 max-h-[70vh] w-60 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {isTrackerEnabled(user, 'TECH') && (
                    <Link
                      href="/applications"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Briefcase className="h-4 w-4 text-indigo-600" />
                      Technical Jobs
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'GOVT') && (
                    <Link
                      href="/govt-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <Landmark className="h-4 w-4 text-emerald-600" />
                      Govt Jobs (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'UNIVERSITY') && (
                    <Link
                      href="/university-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                    >
                      <GraduationCap className="h-4 w-4 text-violet-600" />
                      University Jobs (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'BANK') && (
                    <Link
                      href="/bank-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-700"
                    >
                      <Building className="h-4 w-4 text-amber-600" />
                      Bank Jobs (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'NGO') && (
                    <Link
                      href="/ngo-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700"
                    >
                      <Globe className="h-4 w-4 text-teal-600" />
                      NGO / INGO / UN (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'CORPORATE') && (
                    <Link
                      href="/corporate-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-700"
                    >
                      <Building2 className="h-4 w-4 text-sky-600" />
                      Corporate / MNC (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'DEFENSE') && (
                    <Link
                      href="/defense-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <Shield className="h-4 w-4 text-emerald-700" />
                      Defense &amp; Forces (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'HEALTHCARE') && (
                    <Link
                      href="/healthcare-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Stethoscope className="h-4 w-4 text-rose-600" />
                      Healthcare &amp; Pharma (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'RMG') && (
                    <Link
                      href="/rmg-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                    >
                      <Factory className="h-4 w-4 text-orange-600" />
                      RMG &amp; Textile (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'AUTONOMOUS') && (
                    <Link
                      href="/autonomous-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-cyan-50 hover:text-cyan-700"
                    >
                      <Zap className="h-4 w-4 text-cyan-600" />
                      Autonomous &amp; Utility (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'MEDIA_AVIATION') && (
                    <Link
                      href="/media-aviation-jobs"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-fuchsia-50 hover:text-fuchsia-700"
                    >
                      <Plane className="h-4 w-4 text-fuchsia-600" />
                      Media, Aviation &amp; Hotel (BD)
                    </Link>
                  )}
                  {isTrackerEnabled(user, 'RESEARCH') && (
                    <Link
                      href="/research-projects"
                      onClick={() => setViewMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <FlaskConical className="h-4 w-4 text-indigo-600" />
                      Research, Thesis &amp; PhD
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={addMenuOpen}
                onClick={() => {
                  setAddMenuOpen((prev) => !prev);
                  setViewMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Application
                <ChevronDown className="h-4 w-4 text-indigo-100" />
              </button>
              {addMenuOpen && (
                <div className="absolute left-0 sm:left-auto sm:right-0 z-20 mt-2 max-h-[70vh] w-60 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  {isTrackerEnabled(user, 'TECH') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Briefcase className="h-4 w-4 text-indigo-600" />
                      Technical Job
                    </button>
                  )}
                  {isTrackerEnabled(user, 'GOVT') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setGovtModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <Landmark className="h-4 w-4 text-emerald-600" />
                      Govt Job Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'UNIVERSITY') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setUnivModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                    >
                      <GraduationCap className="h-4 w-4 text-violet-600" />
                      University Job Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'BANK') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setBankModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-700"
                    >
                      <Building className="h-4 w-4 text-amber-600" />
                      Bank Job Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'NGO') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setNgoModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700"
                    >
                      <Globe className="h-4 w-4 text-teal-600" />
                      NGO / INGO / UN Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'CORPORATE') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setCorpModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-700"
                    >
                      <Building2 className="h-4 w-4 text-sky-600" />
                      Corporate / MNC Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'DEFENSE') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setDefModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <Shield className="h-4 w-4 text-emerald-700" />
                      Defense / Law Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'HEALTHCARE') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setHcModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Stethoscope className="h-4 w-4 text-rose-600" />
                      Healthcare / Pharma Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'RMG') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setRmgModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                    >
                      <Factory className="h-4 w-4 text-orange-600" />
                      RMG / Textile Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'AUTONOMOUS') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setAutoModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-cyan-50 hover:text-cyan-700"
                    >
                      <Zap className="h-4 w-4 text-cyan-600" />
                      Autonomous / Utility Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'MEDIA_AVIATION') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setMaModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-fuchsia-50 hover:text-fuchsia-700"
                    >
                      <Plane className="h-4 w-4 text-fuchsia-600" />
                      Media / Aviation / Hotel Circular
                    </button>
                  )}
                  {isTrackerEnabled(user, 'RESEARCH') && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddMenuOpen(false);
                        setResModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <FlaskConical className="h-4 w-4 text-indigo-600" />
                      Research / Thesis / PhD
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {(() => {
          const urgentUnapplied48h = (summary?.urgentReminders48Hours ?? []).filter(
            (a) => a.status === 'NOT_APPLIED_YET'
          );
          if (urgentUnapplied48h.length === 0) return null;
          return (
            <div
              role="status"
              className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-amber-900">
                    {urgentUnapplied48h.length} unapplied deadline(s) within 48 hours
                  </h2>
                  <p className="text-xs text-amber-800">
                    {urgentUnapplied48h
                      .map((a) => `${a.companyName} (${a.jobRole})`)
                      .join(', ')}
                  </p>
                </div>
              </div>
              <Link
                href="/applications"
                className="text-xs font-semibold text-amber-900 underline hover:text-amber-700"
              >
                Review now
              </Link>
            </div>
          );
        })()}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : (
          summary && (
            <>
              <section aria-label="Job Search Intelligence">
                <Link
                  href="/job-search"
                  className="group flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 p-5 text-white shadow-sm transition-all hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                      <Sparkles className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold">Job Search &amp; AI Intelligence</h2>
                        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">
                          CV Match • Skill Gaps • Cover Letters
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-indigo-100">
                        Upload your CV, discover remote &amp; Bangladesh circulars, check 3-state eligibility &amp; match scores, generate evidence-based cover letters, and transfer jobs into your tracker.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-700 shadow-xs transition-transform group-hover:translate-x-0.5 sm:self-center">
                    <Search className="h-3.5 w-3.5" />
                    Open Job Search
                  </span>
                </Link>
              </section>

              <section aria-label="Summary counters" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                {cards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">{card.label}</span>
                        <span className={`rounded-lg p-2 ${card.color}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
                        {card.value}
                      </p>
                    </div>
                  );
                })}
              </section>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="text-base font-semibold text-slate-900">Applications by Status</h2>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={summary.charts.byStatus.map((item) => ({
                          name: STATUS_LABELS[item.status] || item.status,
                          count: item.count,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="text-base font-semibold text-slate-900">Applications by Month</h2>
                  <div className="mt-4 h-64 w-full">
                    {summary.charts.byMonth.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-sm text-slate-500">
                        Add applications to see monthly trends.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={summary.charts.byMonth}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </section>
              </div>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Upcoming Deadlines (Next 7 Days)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Applications not applied yet on the left, and scheduled Preliminary / Written / Interview stages on the right.
                    </p>
                  </div>
                  {summary.counters.overdue > 0 && (
                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                      {summary.counters.overdue} overdue
                    </span>
                  )}
                </div>

                {(() => {
                  const notAppliedList =
                    summary.upcomingNotApplied7Days ??
                    summary.upcomingDeadlines7Days.filter((a) => a.status === 'NOT_APPLIED_YET');
                  const scheduledList =
                    summary.upcomingScheduled7Days ??
                    summary.upcomingDeadlines7Days.filter(
                      (a) =>
                        a.status === 'PRELIMINARY_SCHEDULED' ||
                        a.status === 'WRITTEN_SCHEDULED' ||
                        a.status === 'INTERVIEW_SCHEDULED'
                    );

                  return (
                    <div className="mt-4 grid gap-6 lg:grid-cols-2">
                      {/* Left Part: Not Applied Yet */}
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                          <h3 className="text-sm font-semibold text-slate-900">
                            Not Applied Yet
                          </h3>
                          <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            {notAppliedList.length}
                          </span>
                        </div>

                        {notAppliedList.length === 0 ? (
                          <p className="mt-4 text-sm text-slate-500">
                            No unapplied applications due within the next 7 days.
                          </p>
                        ) : (
                          <div className="mt-2 divide-y divide-slate-200/70">
                            {notAppliedList.map((app) => (
                              <div
                                key={app.id}
                                className="flex flex-wrap items-center justify-between gap-3 py-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-slate-900">
                                    {app.companyName} —{' '}
                                    <span className="font-normal text-slate-700">{app.jobRole}</span>
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    Due {new Date(app.deadline).toLocaleString()} •{' '}
                                    {app.action || 'Apply before deadline'}
                                  </p>
                                </div>
                                <CountdownBadge deadline={app.deadline} status={app.status} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right Part: Scheduled Interview / Written / Preliminary */}
                      <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/30 p-4">
                        <div className="flex items-center justify-between border-b border-indigo-200/70 pb-2.5">
                          <h3 className="text-sm font-semibold text-indigo-950">
                            Scheduled (Preliminary / Written / Interview)
                          </h3>
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                            {scheduledList.length}
                          </span>
                        </div>

                        {scheduledList.length === 0 ? (
                          <p className="mt-4 text-sm text-slate-500">
                            No scheduled preliminary, written exam, or interview within the next 7 days.
                          </p>
                        ) : (
                          <div className="mt-2 divide-y divide-indigo-200/50">
                            {scheduledList.map((app) => {
                              const eventDate = app.scheduledStageDate || app.deadline;
                              const badge = SCHEDULED_STAGE_BADGE[app.status];
                              return (
                                <div
                                  key={app.id}
                                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                                >
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <p className="text-sm font-semibold text-slate-900">
                                        {app.companyName} —{' '}
                                        <span className="font-normal text-slate-700">
                                          {app.jobRole}
                                        </span>
                                      </p>
                                      {badge && (
                                        <span
                                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                                        >
                                          {badge.label}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-600">
                                      {app.scheduledStageDate ? 'Scheduled:' : 'Expected / Deadline:'}{' '}
                                      {new Date(eventDate).toLocaleString()}
                                      {app.action ? ` • ${app.action}` : ''}
                                    </p>
                                  </div>
                                  <CountdownBadge deadline={eventDate} status={app.status} />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </section>
            </>
          )
        )}
      </div>

      <ApplicationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          invalidateCache('applications_list');
          loadSummary();
        }}
      />

      <GovtJobModal
        open={govtModalOpen}
        onClose={() => setGovtModalOpen(false)}
        onSaved={() => {
          invalidateCache('govt_jobs_list');
          loadSummary();
        }}
      />

      <UniversityJobModal
        open={univModalOpen}
        onClose={() => setUnivModalOpen(false)}
        onSaved={() => {
          invalidateCache('university_jobs_list');
          loadSummary();
        }}
      />

      <BankJobModal
        open={bankModalOpen}
        onClose={() => setBankModalOpen(false)}
        onSaved={() => {
          invalidateCache('bank_jobs_list');
          loadSummary();
        }}
      />

      <NgoJobModal
        open={ngoModalOpen}
        onClose={() => setNgoModalOpen(false)}
        onSaved={() => {
          invalidateCache('ngo_jobs_list');
          loadSummary();
        }}
      />

      <CorporateJobModal
        open={corpModalOpen}
        onClose={() => setCorpModalOpen(false)}
        onSaved={() => {
          invalidateCache('corporate_jobs_list');
          loadSummary();
        }}
      />

      <DefenseJobModal
        open={defModalOpen}
        onClose={() => setDefModalOpen(false)}
        onSaved={() => {
          invalidateCache('defense_jobs_list');
          loadSummary();
        }}
      />

      <HealthcareJobModal
        open={hcModalOpen}
        onClose={() => setHcModalOpen(false)}
        onSaved={() => {
          invalidateCache('healthcare_jobs_list');
          loadSummary();
        }}
      />

      <RmgJobModal
        open={rmgModalOpen}
        onClose={() => setRmgModalOpen(false)}
        onSaved={() => {
          invalidateCache('rmg_jobs_list');
          loadSummary();
        }}
      />

      <AutonomousJobModal
        open={autoModalOpen}
        onClose={() => setAutoModalOpen(false)}
        onSaved={() => {
          invalidateCache('autonomous_jobs_list');
          loadSummary();
        }}
      />

      <MediaAviationJobModal
        open={maModalOpen}
        onClose={() => setMaModalOpen(false)}
        onSaved={() => {
          invalidateCache('media_aviation_jobs_list');
          loadSummary();
        }}
      />

      <ResearchAppModal
        open={resModalOpen}
        onClose={() => setResModalOpen(false)}
        onSaved={() => {
          invalidateCache('research_apps_list');
          loadSummary();
        }}
      />
    </AppShell>
  );
}
