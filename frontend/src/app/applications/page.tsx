'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { flexRender, SortingState } from '@tanstack/react-table';
import {
  LegacyColumnDef as ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useLegacyTable as useReactTable,
} from '@tanstack/react-table/legacy';
import {
  ArrowRight,
  ArrowUpDown,
  Banknote,
  Briefcase,
  Calendar,
  Download,
  ExternalLink,
  FileText,
  LayoutGrid,
  List,
  Mail,
  Pencil,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ApplicationCategoryCards } from '@/components/ApplicationCategoryCards';
import { CountdownBadge } from '@/components/CountdownBadge';
import { ApplicationModal } from '@/components/ApplicationModal';
import { ApplicationDetailModal } from '@/components/ApplicationDetailModal';
import { ShareApplicationsModal } from '@/components/ShareApplicationsModal';
import { api, getApiErrorMessage } from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import { useAuth } from '@/context/AuthContext';
import { getDefaultTrackerHref, isTrackerEnabled } from '@/lib/trackers';
import { Application, ApplicationStatus, CompanyTier } from '@/types';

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

const SCHEDULED_STAGE_LABEL: Partial<Record<ApplicationStatus, string>> = {
  PRELIMINARY_SCHEDULED: 'Preliminary Date & Time (Expected / Exact)',
  WRITTEN_SCHEDULED: 'Written Exam Date & Time (Expected / Exact)',
  INTERVIEW_SCHEDULED: 'Interview Date & Time (Expected / Exact)',
};

function isScheduledStatus(status: ApplicationStatus): boolean {
  return (
    status === 'PRELIMINARY_SCHEDULED' ||
    status === 'WRITTEN_SCHEDULED' ||
    status === 'INTERVIEW_SCHEDULED'
  );
}

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function ApplicationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);

  useEffect(() => {
    if (user && !isTrackerEnabled(user, 'TECH')) {
      router.replace(getDefaultTrackerHref(user));
    }
  }, [user, router]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedShareIds, setSelectedShareIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleShareSelect = (id: string) => {
    setSelectedShareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const fetchApplications = useCallback(async () => {
    const hasFilters = Boolean(search.trim() || statusFilter || tierFilter || overdueOnly);
    try {
      if (!hasFilters && !getCached<Application[]>('applications_list')) {
        setLoading(true);
      }
      const params: Record<string, string> = { limit: '100' };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (tierFilter) params.tier = tierFilter;
      if (overdueOnly) params.overdue = 'true';

      const res = await api.get('/applications', { params });
      setApplications(res.data.data.items);
      if (!hasFilters) {
        setCached('applications_list', res.data.data.items);
      }
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load applications'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, tierFilter, overdueOnly]);

  useEffect(() => {
    if (!search.trim() && !statusFilter && !tierFilter && !overdueOnly) {
      const cached = getCached<Application[]>('applications_list');
      if (cached) {
        setApplications(cached);
        setLoading(false);
      }
    }
    if (!search.trim()) {
      fetchApplications();
      return;
    }
    const timer = setTimeout(() => {
      fetchApplications();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchApplications, search, statusFilter, tierFilter, overdueOnly]);

  const handleStatusChange = async (id: string, status: ApplicationStatus) => {
    const prev = applications;
    const next = prev.map((a) => (a.id === id ? { ...a, status } : a));
    setApplications(next);
    setCached('applications_list', next);
    invalidateCache('dashboard_summary');
    setNotice('Status updated.');
    try {
      await api.patch(`/applications/${id}`, { status });
    } catch (err) {
      setApplications(prev);
      setCached('applications_list', prev);
      setNotice(null);
      setError(getApiErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleScheduledStageDateChange = async (id: string, localDateTime: string) => {
    const isoValue = localDateTime ? new Date(localDateTime).toISOString() : null;
    const prev = applications;
    const next = prev.map((a) => (a.id === id ? { ...a, scheduledStageDate: isoValue } : a));
    setApplications(next);
    setCached('applications_list', next);
    invalidateCache('dashboard_summary');
    setNotice(isoValue ? 'Scheduled date & time saved.' : 'Scheduled date cleared.');
    try {
      await api.patch(`/applications/${id}`, { scheduledStageDate: isoValue });
    } catch (err) {
      setApplications(prev);
      setCached('applications_list', prev);
      setNotice(null);
      setError(getApiErrorMessage(err, 'Failed to save scheduled date'));
    }
  };

  const handleDelete = async (app: Application) => {
    if (!window.confirm(`Delete application for ${app.companyName} (${app.jobRole})?`)) return;
    const prev = applications;
    const next = prev.filter((a) => a.id !== app.id);
    setApplications(next);
    setCached('applications_list', next);
    invalidateCache('dashboard_summary');
    setNotice('Application deleted.');
    try {
      await api.delete(`/applications/${app.id}`);
    } catch (err) {
      setApplications(prev);
      setCached('applications_list', prev);
      setNotice(null);
      setError(getApiErrorMessage(err, 'Failed to delete application'));
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/applications/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'job-applications.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export CSV'));
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const csvText = await file.text();
      const res = await api.post('/applications/import', { csv: csvText });
      setNotice(res.data.message);
      fetchApplications();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to import CSV'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const columns = useMemo<ColumnDef<Application>[]>(
    () => [
      {
        accessorKey: 'companyName',
        header: 'Company & Role',
        cell: ({ row }) => {
          const app = row.original;
          return (
            <div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedApp(app)}
                  className="font-semibold text-slate-900 hover:text-indigo-600 text-left"
                >
                  {app.companyName}
                </button>
                {app.jobPostLink && (
                  <a
                    href={app.jobPostLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open job post for ${app.companyName}`}
                    className="text-indigo-600 hover:text-indigo-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <p className="text-xs text-slate-600">{app.jobRole}</p>
              {app.hrContact && <p className="text-xs text-slate-400">HR: {app.hrContact}</p>}
              {app.approxJoiningDate && (
                <p className="text-xs text-slate-400">
                  Est. Joining: {new Date(app.approxJoiningDate).toLocaleDateString()}
                </p>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'tier',
        header: 'Tier',
        cell: ({ row }) => (
          <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${TIER_LABELS[row.original.tier].badge}`}>
            {TIER_LABELS[row.original.tier].label}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <select
            aria-label={`Status for ${row.original.companyName}`}
            value={row.original.status}
            onChange={(e) =>
              handleStatusChange(row.original.id, e.target.value as ApplicationStatus)
            }
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ),
      },
      {
        accessorKey: 'deadline',
        header: 'Deadline & Countdown',
        cell: ({ row }) => {
          const effectiveDate =
            isScheduledStatus(row.original.status) && row.original.scheduledStageDate
              ? row.original.scheduledStageDate
              : row.original.deadline;
          return (
            <div className="space-y-1">
              <CountdownBadge deadline={effectiveDate} status={row.original.status} />
              <p className="text-xs text-slate-500">
                {new Date(effectiveDate).toLocaleString()}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: 'action',
        header: 'Next Action',
        cell: ({ row }) => (
          <span className="text-xs text-slate-700">{row.original.action || '—'}</span>
        ),
      },
      {
        accessorKey: 'updatedAt',
        header: 'Last Modified',
        cell: ({ row }) => (
          <span className="text-xs text-slate-500">
            {new Date(row.original.updatedAt).toLocaleDateString()}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Edit ${row.original.companyName}`}
              onClick={() => {
                setEditingApp(row.original);
                setModalOpen(true);
              }}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Delete ${row.original.companyName}`}
              onClick={() => handleDelete(row.original)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: applications,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <ApplicationCategoryCards />

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-slate-900">
              Technical Application Tracker (BD &amp; Worldwide)
            </h1>
            <p className="text-sm text-slate-600">
              Click any card to inspect the full job description, timeline, and notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
              <button
                type="button"
                aria-label="Card view"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'cards' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                aria-label="Table view"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === 'table' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Table
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleImportCsv}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Share2 className="h-4 w-4" />
              {selectedShareIds.length > 0 ? `Share (${selectedShareIds.length})` : 'Share'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingApp(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Application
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

        <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              aria-label="Search company or job role"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or role..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by tier"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Tiers</option>
            <option value="TIER_1">Tier 1</option>
            <option value="TIER_2">Tier 2</option>
            <option value="TIER_3">Tier 3</option>
          </select>

          <label className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Overdue deadlines only
          </label>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">No applications found</h2>
            <p className="mt-1 text-sm text-slate-500">
              Click &ldquo;Add Application&rdquo; to create your first job card.
            </p>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {applications.map((app) => {
              const tierInfo = TIER_LABELS[app.tier];
              const statusInfo =
                STATUS_OPTIONS.find((s) => s.value === app.status) ?? STATUS_OPTIONS[0];

              return (
                <article
                  key={app.id}
                  onClick={() => setSelectedApp(app)}
                  className="group relative min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg"
                >
                  {/* Top gradient accent */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${tierInfo.accent}`} />

                  <div className="flex flex-1 flex-col p-5 space-y-4">
                    {/* Header: Company + Tier + Quick Edit/Delete */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700 ring-1 ring-indigo-100">
                          {app.companyName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-bold text-slate-900 group-hover:text-indigo-600">
                            {app.companyName}
                          </h2>
                          <p className="truncate text-sm font-medium text-slate-600">{app.jobRole}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${app.companyName} to share`}
                          checked={selectedShareIds.includes(app.id)}
                          onChange={() => toggleShareSelect(app.id)}
                          title="Select for sharing"
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 cursor-pointer"
                        />
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tierInfo.badge}`}>
                          {tierInfo.label}
                        </span>
                      </div>
                    </div>

                    {/* Status & Live Countdown */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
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

                      <CountdownBadge
                        deadline={
                          isScheduledStatus(app.status) && app.scheduledStageDate
                            ? app.scheduledStageDate
                            : app.deadline
                        }
                        status={app.status}
                      />
                    </div>

                    {isScheduledStatus(app.status) && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2.5 text-xs"
                      >
                        <label
                          htmlFor={`stage-date-${app.id}`}
                          className="block font-semibold text-indigo-900"
                        >
                          {SCHEDULED_STAGE_LABEL[app.status]}
                        </label>
                        <input
                          id={`stage-date-${app.id}`}
                          type="datetime-local"
                          value={toLocalDateTimeInput(app.scheduledStageDate)}
                          onChange={(e) => handleScheduledStageDateChange(app.id, e.target.value)}
                          className="mt-1 block w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </div>
                    )}

                    {/* Necessary Application Info Grid */}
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

                  {/* Card Footer: Job Link & Edit/Delete Actions */}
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

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${app.companyName}`}
                        onClick={() => {
                          setEditingApp(app);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600 hover:shadow-xs"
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
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="px-4 py-3">
                        {header.isPlaceholder ? null : (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 hover:text-slate-900"
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {header.column.getCanSort() && <ArrowUpDown className="h-3 w-3" />}
                          </button>
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-slate-100">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-top">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ApplicationDetailModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onEdit={(app) => {
          setEditingApp(app);
          setModalOpen(true);
        }}
        onDelete={handleDelete}
      />

      <ApplicationModal
        open={modalOpen}
        initial={editingApp}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          invalidateCache('dashboard_summary');
          fetchApplications();
        }}
      />

      <ShareApplicationsModal
        open={shareModalOpen}
        applications={applications}
        preselectedIds={selectedShareIds}
        onClose={() => setShareModalOpen(false)}
      />
    </AppShell>
  );
}
