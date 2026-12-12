'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flexRender, SortingState } from '@tanstack/react-table';
import {
  LegacyColumnDef as ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  useLegacyTable as useReactTable,
} from '@tanstack/react-table/legacy';
import {
  AlertTriangle,
  ArrowUpDown,
  Banknote,
  Download,
  ExternalLink,
  Landmark,
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Plus,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ApplicationCategoryCards } from '@/components/ApplicationCategoryCards';
import { CountdownBadge } from '@/components/CountdownBadge';
import { GovtJobModal } from '@/components/GovtJobModal';
import { GovtJobDetailModal } from '@/components/GovtJobDetailModal';
import { ShareApplicationsModal } from '@/components/ShareApplicationsModal';
import { api, getApiErrorMessage } from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import { GovtJobApplication, GovtJobStatus } from '@/types';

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

export default function GovtJobsPage() {
  const [jobs, setJobs] = useState<GovtJobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [authenticityFilter, setAuthenticityFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<GovtJobApplication | null>(null);
  const [selectedJob, setSelectedJob] = useState<GovtJobApplication | null>(null);
  const [selectedShareIds, setSelectedShareIds] = useState<string[]>([]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleShareSelect = (id: string) => {
    setSelectedShareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const fetchJobs = useCallback(async () => {
    const hasFilters = Boolean(search.trim() || statusFilter || overdueOnly);
    try {
      if (!hasFilters && !getCached<GovtJobApplication[]>('govt_jobs_list')) {
        setLoading(true);
      }
      const params: Record<string, string> = { limit: '100' };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (overdueOnly) params.overdueOnly = 'true';

      const res = await api.get('/govt-jobs', { params });
      setJobs(res.data.data.items);
      if (!hasFilters) setCached('govt_jobs_list', res.data.data.items);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load government job circulars'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, overdueOnly]);

  useEffect(() => {
    const hasFilters = Boolean(search.trim() || statusFilter || overdueOnly);
    if (!hasFilters) {
      const cached = getCached<GovtJobApplication[]>('govt_jobs_list');
      if (cached) {
        setJobs(cached);
        setLoading(false);
      }
    }
    const timer = setTimeout(fetchJobs, search.trim() ? 200 : 0);
    return () => clearTimeout(timer);
  }, [fetchJobs, search, statusFilter, overdueOnly]);

  const handleStatusChange = async (id: string, status: GovtJobStatus) => {
    const prev = jobs;
    const next = prev.map((j) => (j.id === id ? { ...j, status } : j));
    setJobs(next);
    setCached('govt_jobs_list', next);
    setNotice('Status updated.');
    try {
      await api.patch(`/govt-jobs/${id}`, { status });
    } catch (err) {
      setJobs(prev);
      setCached('govt_jobs_list', prev);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (job: GovtJobApplication) => {
    if (!window.confirm(`Delete circular for ${job.postName} (${job.ministryOrDept})?`)) return;
    const prev = jobs;
    const next = prev.filter((j) => j.id !== job.id);
    setJobs(next);
    setCached('govt_jobs_list', next);
    setNotice('Circular deleted.');
    try {
      await api.delete(`/govt-jobs/${job.id}`);
    } catch (err) {
      setJobs(prev);
      setCached('govt_jobs_list', prev);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const csvText = await file.text();
      const res = await api.post('/govt-jobs/import', { csv: csvText });
      invalidateCache('govt_jobs_list');
      setNotice(res.data.message);
      fetchJobs();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to import CSV'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const visibleJobs = useMemo(() => {
    if (!authenticityFilter) return jobs;
    return jobs.filter((j) => j.authenticity.status === authenticityFilter);
  }, [jobs, authenticityFilter]);

  const columns = useMemo<ColumnDef<GovtJobApplication>[]>(
    () => [
      {
        accessorKey: 'postName',
        header: 'Post & Ministry',
        cell: ({ row }) => {
          const job = row.original;
          return (
            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                aria-label={`Select ${job.postName} to share`}
                checked={selectedShareIds.includes(job.id)}
                onChange={() => toggleShareSelect(job.id)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedJob(job)}
                    className="font-semibold text-slate-900 hover:text-indigo-600 text-left"
                  >
                    {job.postName}
                  </button>
                  {job.portalUrl && (
                    <a
                      href={job.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open portal for ${job.postName}`}
                      className="text-indigo-600 hover:text-indigo-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <p className="text-xs text-slate-600">{job.ministryOrDept}</p>
                {job.memoNumber && (
                  <p className="text-[11px] text-slate-400">Memo: {job.memoNumber}</p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'grade',
        header: 'Grade / Fee',
        cell: ({ row }) => {
          const job = row.original;
          return (
            <div className="space-y-0.5 text-xs">
              {job.grade ? (
                <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
                  {job.grade}
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              )}
              <p className="text-slate-600">Fee: {job.feeAmount || 'N/A'}</p>
            </div>
          );
        },
      },
      {
        id: 'authenticity',
        header: 'Authenticity',
        cell: ({ row }) => {
          const auth = row.original.authenticity;
          if (auth.status === 'VERIFIED') {
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified Official
              </span>
            );
          }
          if (auth.status === 'WARNING') {
            return (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                <ShieldAlert className="h-3.5 w-3.5" /> Check Authenticity
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" /> Needs Verification
            </span>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const job = row.original;
          const statusInfo =
            GOVT_STATUS_OPTIONS.find((s) => s.value === job.status) ?? GOVT_STATUS_OPTIONS[0];
          return (
            <select
              aria-label={`Status for ${job.postName}`}
              value={job.status}
              onChange={(e) => handleStatusChange(job.id, e.target.value as GovtJobStatus)}
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusInfo.pill}`}
            >
              {GOVT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          );
        },
      },
      {
        accessorKey: 'closingDate',
        header: 'Closing Date',
        cell: ({ row }) => {
          const job = row.original;
          const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';
          return (
            <div className="space-y-1">
              <CountdownBadge
                deadline={job.closingDate}
                status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
              />
              <p className="text-xs text-slate-500">
                {new Date(job.closingDate).toLocaleDateString()}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: 'eligibleDistricts',
        header: 'Districts',
        cell: ({ row }) => (
          <span className="text-xs text-slate-600 line-clamp-2 max-w-[160px]">
            {row.original.eligibleDistricts || 'All Districts'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={`Edit ${row.original.postName}`}
              onClick={() => {
                setEditingJob(row.original);
                setModalOpen(true);
              }}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Delete ${row.original.postName}`}
              onClick={() => handleDelete(row.original)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [selectedShareIds]
  );

  const table = useReactTable({
    data: visibleJobs,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/govt-jobs/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'govt-job-applications.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export CSV'));
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ApplicationCategoryCards />

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-slate-900">Govt Job Tracker (BD)</h1>
            <p className="text-sm text-slate-600">
              Track circulars, grades, district eligibility, Teletalk fees, and .gov.bd authenticity.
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
              <Download className="h-4 w-4" /> Export CSV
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
                setEditingJob(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Add Circular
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
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ministry, post, memo no., or district..."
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
            {GOVT_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by authenticity"
            value={authenticityFilter}
            onChange={(e) => setAuthenticityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Authenticity</option>
            <option value="VERIFIED">Verified Official</option>
            <option value="UNVERIFIED">Needs Verification</option>
            <option value="WARNING">Check Authenticity</option>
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
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : visibleJobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Landmark className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">No govt job circulars yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Click &ldquo;Add Circular&rdquo; or &ldquo;Import CSV&rdquo; to track a Bangladesh government job circular.
            </p>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleJobs.map((job) => {
              const statusInfo =
                GOVT_STATUS_OPTIONS.find((s) => s.value === job.status) ?? GOVT_STATUS_OPTIONS[0];
              const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

              return (
                <article
                  key={job.id}
                  onClick={() => setSelectedJob(job)}
                  className="group min-w-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg"
                >
                  <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 to-teal-500" />

                  <div className="flex flex-1 flex-col p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          aria-label={`Select ${job.postName} to share`}
                          checked={selectedShareIds.includes(job.id)}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => toggleShareSelect(job.id)}
                          className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                          <Landmark className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-bold text-slate-900 group-hover:text-indigo-600">
                            {job.postName}
                          </h2>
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

                    {/* Authenticity & Countdown */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {job.authenticity.status === 'VERIFIED' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" /> Verified Official
                        </span>
                      ) : job.authenticity.status === 'WARNING' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                          <ShieldAlert className="h-3.5 w-3.5" /> Check Domain
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5" /> Unverified
                        </span>
                      )}

                      <CountdownBadge
                        deadline={job.closingDate}
                        status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                      />
                    </div>

                    <div onClick={(e) => e.stopPropagation()}>
                      <select
                        value={job.status}
                        onChange={(e) => handleStatusChange(job.id, e.target.value as GovtJobStatus)}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${statusInfo.pill}`}
                      >
                        {GOVT_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                          <Banknote className="h-3.5 w-3.5 text-emerald-600" />
                          {job.feeAmount || 'Fee: N/A'}
                        </span>
                        {job.vacancies && (
                          <span className="font-semibold text-indigo-700">{job.vacancies} posts</span>
                        )}
                      </div>
                      <p className="flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                        <span className="truncate">{job.eligibleDistricts || 'Districts: N/A'}</span>
                      </p>
                      <p className="text-slate-400">
                        Closes: {new Date(job.closingDate).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3"
                  >
                    {job.portalUrl ? (
                      <a
                        href={job.portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        Apply Portal <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">Click card for details</span>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${job.postName}`}
                        onClick={() => {
                          setEditingJob(job);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${job.postName}`}
                        onClick={() => handleDelete(job)}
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
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-middle">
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

      <GovtJobDetailModal
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onEdit={(job) => {
          setEditingJob(job);
          setModalOpen(true);
        }}
        onDelete={handleDelete}
      />

      <GovtJobModal
        open={modalOpen}
        initial={editingJob}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          invalidateCache('govt_jobs_list');
          fetchJobs();
        }}
      />

      <ShareApplicationsModal
        open={shareModalOpen}
        category="GOVT"
        govtJobs={jobs}
        preselectedIds={selectedShareIds}
        onClose={() => setShareModalOpen(false)}
      />
    </AppShell>
  );
}
