'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  FlaskConical,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Share2,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ApplicationCategoryCards } from '@/components/ApplicationCategoryCards';
import { CountdownBadge } from '@/components/CountdownBadge';
import { ResearchAppModal } from '@/components/ResearchAppModal';
import { ResearchAppDetailModal } from '@/components/ResearchAppDetailModal';
import { ShareApplicationsModal } from '@/components/ShareApplicationsModal';
import { api, getApiErrorMessage } from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import {
  ResearchAppStatus,
  ResearchApplication,
  ResearchFundingType,
  ResearchOutreachStatus,
  ResearchTrack,
} from '@/types';

const RESEARCH_CACHE_KEY = 'research_apps_list';

const STATUS_OPTIONS: { value: ResearchAppStatus; label: string; pill: string }[] = [
  { value: 'SHORTLISTED_EXPLORING', label: 'Shortlisted / Exploring', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'SUPERVISOR_OUTREACH', label: 'Supervisor Outreach', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'PROPOSAL_SOP_DRAFTING', label: 'Proposal / SOP / LORs', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'SUBMITTED', label: 'Submitted / Enrolled', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'INTERVIEW_OR_DEFENSE', label: 'PI Interview / Defense', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'DATA_OR_LAB_EXECUTION', label: 'Data / Lab Execution', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'OFFER_OR_COMPLETED', label: 'Offer / Completed', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED_OR_DROPPED', label: 'Rejected / Dropped', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const TRACK_LABELS: Record<ResearchTrack, string> = {
  PHD_APPLICATION: 'PhD Program',
  MASTERS_THESIS: "Master's Thesis",
  UNDERGRAD_THESIS: 'Undergrad Thesis',
  RESEARCH_PROJECT: 'Research Project / RA',
  POSTDOC_FELLOWSHIP: 'Postdoc / Fellowship',
};

const FUNDING_LABELS: Record<ResearchFundingType, string> = {
  FULLY_FUNDED_GRA_TA: 'Fully Funded (GRA/GTA)',
  FELLOWSHIP_SCHOLARSHIP: 'Fellowship / Scholarship',
  UNIVERSITY_GRANT: 'University / PI Grant',
  CONFERENCE_TRAVEL_GRANT: 'Conference / Travel Grant',
  SELF_FUNDED_OR_UNPAID: 'Self-Funded / Credit',
};

const OUTREACH_LABELS: Record<ResearchOutreachStatus, string> = {
  NOT_CONTACTED: 'Not Contacted',
  EMAIL_SENT: 'Email Sent',
  FOLLOW_UP_SENT: 'Follow-Up Sent',
  POSITIVE_REPLY: 'Positive Reply',
  SUPERVISOR_CONFIRMED: 'PI Confirmed',
  NO_VACANCY_OR_DECLINED: 'No Vacancy / Declined',
};

export default function ResearchProjectsPage() {
  const [apps, setApps] = useState<ResearchApplication[]>(
    () => getCached<ResearchApplication[]>(RESEARCH_CACHE_KEY) ?? []
  );
  const [loading, setLoading] = useState(() => !getCached(RESEARCH_CACHE_KEY));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [trackFilter, setTrackFilter] = useState('');
  const [fundingFilter, setFundingFilter] = useState('');
  const [outreachFilter, setOutreachFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResearchApplication | null>(null);
  const [viewing, setViewing] = useState<ResearchApplication | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadApps = useCallback(
    async (opts?: { force?: boolean }) => {
      const isDefaultQuery =
        !search && !statusFilter && !trackFilter && !fundingFilter && !outreachFilter && !overdueOnly;
      if (isDefaultQuery && !opts?.force) {
        const cached = getCached<ResearchApplication[]>(RESEARCH_CACHE_KEY);
        if (cached) {
          setApps(cached);
          setLoading(false);
          return;
        }
      }

      if (!apps.length) setLoading(true);
      try {
        const res = await api.get('/research-apps', {
          params: {
            search: search || undefined,
            status: statusFilter || undefined,
            track: trackFilter || undefined,
            fundingType: fundingFilter || undefined,
            outreachStatus: outreachFilter || undefined,
            overdueOnly: overdueOnly ? 'true' : undefined,
            limit: 100,
          },
        });
        const items: ResearchApplication[] = res.data.data.items;
        setApps(items);
        if (isDefaultQuery) {
          setCached(RESEARCH_CACHE_KEY, items);
        }
        setError(null);
      } catch (err) {
        setError(getApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, trackFilter, fundingFilter, outreachFilter, overdueOnly, apps.length]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadApps();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadApps]);

  const handleStatusChange = async (id: string, status: ResearchAppStatus) => {
    const prev = apps;
    const next = prev.map((a) => (a.id === id ? { ...a, status } : a));
    setApps(next);
    setCached(RESEARCH_CACHE_KEY, next);
    setNotice('Status updated.');
    try {
      await api.patch(`/research-apps/${id}`, { status });
    } catch (err) {
      setApps(prev);
      setCached(RESEARCH_CACHE_KEY, prev);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (app: ResearchApplication) => {
    if (!window.confirm(`Delete "${app.projectTitle}" (${app.institutionName})?`)) return;
    const prev = apps;
    const next = prev.filter((a) => a.id !== app.id);
    setApps(next);
    setCached(RESEARCH_CACHE_KEY, next);
    setNotice('Research / Thesis / PhD entry deleted.');
    try {
      await api.delete(`/research-apps/${app.id}`);
    } catch (err) {
      setApps(prev);
      setCached(RESEARCH_CACHE_KEY, prev);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/research-apps/export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'research-thesis-phd-tracker.csv';
      a.click();
      URL.revokeObjectURL(url);
      setNotice('Exported Research / Thesis / PhD records to CSV.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const csvText = await file.text();
      const res = await api.post('/research-apps/import', { csv: csvText });
      setNotice(res.data.message);
      invalidateCache(RESEARCH_CACHE_KEY);
      loadApps({ force: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const outreachPendingCount = apps.filter((a) => a.compliance.needsSupervisorOutreach).length;
  const fundedCount = apps.filter((a) => a.compliance.isFundedTrack).length;
  const irbCount = apps.filter((a) => a.compliance.requiresEthicsOrIrb).length;
  const overdueCount = apps.filter((a) => a.isOverdue).length;

  return (
    <AppShell>
      <div className="space-y-6">
        <ApplicationCategoryCards />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
              <FlaskConical className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Research, Thesis &amp; PhD Tracker</h1>
              <p className="text-sm text-slate-600">
                Manage PhD applications, UG/MS theses &amp; funded research projects — supervisor outreach, SOP/LORs, GRA/fellowships &amp; IRB ethics
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleImportCsv}
            />
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Research / PhD
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Total Tracked</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{apps.length}</p>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 shadow-xs">
            <p className="text-xs font-medium text-indigo-800">Outreach Pending</p>
            <p className="mt-1 text-2xl font-bold text-indigo-700">{outreachPendingCount}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 shadow-xs">
            <p className="text-xs font-medium text-emerald-800">Funded / Grant Tracks</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{fundedCount}</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 shadow-xs">
            <p className="text-xs font-medium text-rose-800">Overdue Deadlines ({irbCount} IRB)</p>
            <p className="mt-1 text-2xl font-bold text-rose-700">{overdueCount}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search university, thesis topic, research area, supervisor..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by academic track"
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Tracks</option>
            {Object.entries(TRACK_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by funding type"
            value={fundingFilter}
            onChange={(e) => setFundingFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Funding</option>
            {Object.entries(FUNDING_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by supervisor outreach"
            value={outreachFilter}
            onChange={(e) => setOutreachFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Outreach</option>
            {Object.entries(OUTREACH_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-rose-600"
            />
            Overdue only
          </label>

          <div className="ml-auto inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card view"
              className={`rounded-md p-1.5 ${viewMode === 'cards' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500'}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-md p-1.5 ${viewMode === 'table' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500'}`}
            >
              <Table2 className="h-4 w-4" />
            </button>
          </div>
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

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : apps.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <FlaskConical className="mx-auto h-10 w-10 text-indigo-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              No research projects, theses, or PhD applications yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Track potential supervisors, cold emails, SOP/proposal drafts, LORs, GRA/fellowships, and submission deadlines.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add First Entry
            </button>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {apps.map((app) => {
              const statusInfo = STATUS_OPTIONS.find((s) => s.value === app.status) ?? STATUS_OPTIONS[0];
              const isTerminal =
                app.status === 'OFFER_OR_COMPLETED' || app.status === 'REJECTED_OR_DROPPED';

              return (
                <article
                  key={app.id}
                  onClick={() => setViewing(app)}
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
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
                        {TRACK_LABELS[app.track]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Status for ${app.projectTitle}`}
                          value={app.status}
                          onChange={(e) =>
                            handleStatusChange(app.id, e.target.value as ResearchAppStatus)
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
                      <CountdownBadge
                        deadline={app.closingDate}
                        status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                      />
                    </div>

                    <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs space-y-1.5 text-slate-700">
                      <div className="truncate">
                        <span className="font-semibold">Supervisor:</span>{' '}
                        {app.supervisorName || 'TBD'} ({OUTREACH_LABELS[app.outreachStatus]})
                      </div>
                      <div className="truncate">
                        <span className="font-semibold">Funding:</span>{' '}
                        {app.stipendOrGrant || FUNDING_LABELS[app.fundingType]}
                      </div>
                      <div className="truncate">
                        <span className="font-semibold">LORs / SOP:</span>{' '}
                        {app.lorStatus || app.proposalOrSopStatus || 'Not updated yet'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Deadline: {new Date(app.closingDate).toLocaleString()}
                      </div>
                    </div>

                    {app.compliance.reminders.length > 0 && (
                      <div className="flex items-start gap-1.5 rounded-lg bg-amber-50/80 px-2.5 py-1.5 text-[11px] text-amber-900">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span className="line-clamp-2">{app.compliance.reminders[0]}</span>
                      </div>
                    )}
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

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${app.projectTitle}`}
                        onClick={() => {
                          setEditing(app);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${app.projectTitle}`}
                        onClick={() => handleDelete(app)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 text-left font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">University / Topic</th>
                  <th className="px-4 py-3">Track</th>
                  <th className="px-4 py-3">Supervisor &amp; Outreach</th>
                  <th className="px-4 py-3">Funding</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((app) => (
                  <tr
                    key={app.id}
                    onClick={() => setViewing(app)}
                    className="cursor-pointer hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{app.projectTitle}</div>
                      <div className="text-slate-500">{app.institutionName}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{TRACK_LABELS[app.track]}</td>
                    <td className="px-4 py-3 text-slate-700">
                      <div>{app.supervisorName || 'TBD'}</div>
                      <div className="text-[11px] text-slate-500">
                        {OUTREACH_LABELS[app.outreachStatus]}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {app.stipendOrGrant || FUNDING_LABELS[app.fundingType]}
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={app.status}
                        onChange={(e) =>
                          handleStatusChange(app.id, e.target.value as ResearchAppStatus)
                        }
                        className="rounded-full border border-slate-300 px-2 py-1 text-xs font-semibold"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(app.closingDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(app);
                          setModalOpen(true);
                        }}
                        className="rounded p-1 text-slate-500 hover:text-indigo-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(app)}
                        className="ml-1 rounded p-1 text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ResearchAppModal
        open={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          invalidateCache(RESEARCH_CACHE_KEY);
          loadApps({ force: true });
        }}
      />

      <ResearchAppDetailModal
        app={viewing}
        onClose={() => setViewing(null)}
        onEdit={(app) => {
          setEditing(app);
          setModalOpen(true);
        }}
        onDelete={handleDelete}
      />

      <ShareApplicationsModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        category="RESEARCH"
        researchApps={apps}
      />
    </AppShell>
  );
}
