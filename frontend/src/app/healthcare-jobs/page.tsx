'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Share2,
  Stethoscope,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ApplicationCategoryCards } from '@/components/ApplicationCategoryCards';
import { CountdownBadge } from '@/components/CountdownBadge';
import { HealthcareJobModal } from '@/components/HealthcareJobModal';
import { HealthcareJobDetailModal } from '@/components/HealthcareJobDetailModal';
import { ShareApplicationsModal } from '@/components/ShareApplicationsModal';
import { api, getApiErrorMessage } from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import {
  HealthcareJobApplication,
  HealthcareJobStatus,
  HealthcareLicenseBody,
  HealthcareSectorTrack,
} from '@/types';

const HEALTHCARE_CACHE_KEY = 'healthcare_jobs_list';

const STATUS_OPTIONS: { value: HealthcareJobStatus; label: string; pill: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet', pill: 'border-slate-300 bg-slate-100 text-slate-700' },
  { value: 'APPLIED_CV_SUBMITTED', label: 'Applied / CV Submitted', pill: 'border-blue-200 bg-blue-50 text-blue-700' },
  { value: 'WALK_IN_ATTENDED', label: 'Walk-In Attended', pill: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'WRITTEN_TEST', label: 'Written Test', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'CLINICAL_OR_PANEL_VIVA', label: 'Clinical / Panel Viva', pill: 'border-amber-200 bg-amber-50 text-amber-800' },
  { value: 'TRAINING_OR_PROBATION', label: 'Training / Probation', pill: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
];

const TRACK_LABELS: Record<HealthcareSectorTrack, string> = {
  PHARMA_SALES_MPO: 'Pharma Sales (MPO/MIO)',
  PHARMA_PLANT_QA_QC: 'Pharma Plant (QA/QC/Prod)',
  PHARMA_CORPORATE_PMD: 'Pharma Corporate / PMD',
  HOSPITAL_DOCTOR: 'Hospital Doctor',
  HOSPITAL_NURSE_MIDWIFE: 'Nurse / Midwife',
  DIAGNOSTIC_LAB_TECH: 'Diagnostic / Lab Tech',
};

const LICENSE_LABELS: Record<HealthcareLicenseBody, string> = {
  NONE: 'No License',
  BMDC: 'BMDC',
  BNMC: 'BNMC',
  PCB_GRADE_A: 'PCB Grade-A',
  STATE_MEDICAL_FACULTY: 'State Med Faculty',
};

export default function HealthcareJobsPage() {
  const [jobs, setJobs] = useState<HealthcareJobApplication[]>(
    () => getCached<HealthcareJobApplication[]>(HEALTHCARE_CACHE_KEY) ?? []
  );
  const [loading, setLoading] = useState(() => !getCached(HEALTHCARE_CACHE_KEY));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [trackFilter, setTrackFilter] = useState('');
  const [licenseFilter, setLicenseFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HealthcareJobApplication | null>(null);
  const [viewing, setViewing] = useState<HealthcareJobApplication | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadJobs = useCallback(
    async (opts?: { force?: boolean }) => {
      const isDefaultQuery = !search && !statusFilter && !trackFilter && !licenseFilter && !overdueOnly;
      if (isDefaultQuery && !opts?.force) {
        const cached = getCached<HealthcareJobApplication[]>(HEALTHCARE_CACHE_KEY);
        if (cached) {
          setJobs(cached);
          setLoading(false);
          return;
        }
      }

      if (!jobs.length) setLoading(true);
      try {
        const res = await api.get('/healthcare-jobs', {
          params: {
            search: search || undefined,
            status: statusFilter || undefined,
            sectorTrack: trackFilter || undefined,
            licenseBody: licenseFilter || undefined,
            overdueOnly: overdueOnly ? 'true' : undefined,
            limit: 100,
          },
        });
        const items: HealthcareJobApplication[] = res.data.data.items;
        setJobs(items);
        if (isDefaultQuery) {
          setCached(HEALTHCARE_CACHE_KEY, items);
        }
        setError(null);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load healthcare & pharma circulars'));
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, trackFilter, licenseFilter, overdueOnly, jobs.length]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      loadJobs();
    }, 150);
    return () => clearTimeout(t);
  }, [loadJobs]);

  const handleStatusChange = async (jobId: string, status: HealthcareJobStatus) => {
    const prev = jobs;
    const next = prev.map((j) => (j.id === jobId ? { ...j, status } : j));
    setJobs(next);
    setCached(HEALTHCARE_CACHE_KEY, next);
    setNotice('Status updated.');
    try {
      await api.patch(`/healthcare-jobs/${jobId}`, { status });
    } catch (err) {
      setJobs(prev);
      setCached(HEALTHCARE_CACHE_KEY, prev);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (job: HealthcareJobApplication) => {
    if (!window.confirm(`Delete circular for ${job.postName} (${job.organizationName})?`)) return;
    const prev = jobs;
    const next = prev.filter((j) => j.id !== job.id);
    setJobs(next);
    setCached(HEALTHCARE_CACHE_KEY, next);
    setNotice('Circular deleted.');
    try {
      await api.delete(`/healthcare-jobs/${job.id}`);
    } catch (err) {
      setJobs(prev);
      setCached(HEALTHCARE_CACHE_KEY, prev);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/healthcare-jobs/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'healthcare-pharma-applications.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setNotice('Exported Healthcare & Pharma circulars to CSV.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export CSV'));
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const csv = await file.text();
      const res = await api.post('/healthcare-jobs/import', { csv });
      invalidateCache(HEALTHCARE_CACHE_KEY);
      setNotice(res.data.message || 'Imported circulars.');
      loadJobs({ force: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to import CSV'));
    } finally {
      e.target.value = '';
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <ApplicationCategoryCards />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Healthcare &amp; Pharma Job Tracker (BD)
            </h1>
            <p className="text-sm text-slate-600">
              Track hospital, diagnostic, pharma plant (QA/QC/Production), PMD, and MPO circulars with BMDC/BNMC/PCB licensing and walk-in alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-xs" role="group" aria-label="View mode">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'cards' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'table' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" /> Table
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" /> Import CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Share2 className="h-4 w-4" /> Share
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Plus className="h-4 w-4" /> Add Circular
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, hospital, post, or location..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-rose-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by sector track"
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
          >
            <option value="">All Tracks</option>
            {Object.entries(TRACK_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by license body"
            value={licenseFilter}
            onChange={(e) => setLicenseFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
          >
            <option value="">All Licenses</option>
            {Object.entries(LICENSE_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              Overdue
            </label>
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
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <Stethoscope className="mx-auto h-10 w-10 text-rose-400" />
            <h3 className="mt-3 text-base font-bold text-slate-900">
              No Healthcare or Pharma circulars tracked yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Add circulars for Square, Beximco, Incepta, Renata, or hospitals with BMDC/BNMC/PCB tracking.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              <Plus className="h-4 w-4" /> Add First Circular
            </button>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => {
              const statusInfo =
                STATUS_OPTIONS.find((s) => s.value === job.status) ?? STATUS_OPTIONS[0];
              const isTerminal = job.status === 'OFFER_RECEIVED' || job.status === 'REJECTED';

              return (
                <article
                  key={job.id}
                  onClick={() => setViewing(job)}
                  className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-lg"
                >
                  <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 to-pink-600" />

                  <div className="flex flex-1 flex-col space-y-3.5 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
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
                      <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                        {TRACK_LABELS[job.sectorTrack]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Status for ${job.postName}`}
                          value={job.status}
                          onChange={(e) =>
                            handleStatusChange(job.id, e.target.value as HealthcareJobStatus)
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
                        deadline={job.closingDate}
                        status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                      />
                    </div>

                    <div className="space-y-1.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                      <div className="truncate">
                        <span className="font-semibold">License:</span>{' '}
                        {LICENSE_LABELS[job.licenseBody]}
                        {job.licenseRegType ? ` (${job.licenseRegType})` : ''}
                      </div>
                      <div className="truncate">
                        <span className="font-semibold">Location:</span>{' '}
                        {job.workLocation || 'Location N/A'}
                        {job.hiringMode === 'WALK_IN_INTERVIEW' ? ' • Walk-In' : ''}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Closing: {new Date(job.closingDate).toLocaleString()}
                      </div>
                    </div>

                    {job.compliance.reminders.length > 0 && (
                      <div className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-amber-900">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span className="line-clamp-2">{job.compliance.reminders[0]}</span>
                      </div>
                    )}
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
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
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
                          setEditing(job);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-rose-600"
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
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Post &amp; Organization</th>
                  <th className="px-4 py-3">Track</th>
                  <th className="px-4 py-3">License</th>
                  <th className="px-4 py-3">Location / Mode</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => {
                  const statusInfo =
                    STATUS_OPTIONS.find((s) => s.value === job.status) ?? STATUS_OPTIONS[0];
                  return (
                    <tr
                      key={job.id}
                      onClick={() => setViewing(job)}
                      className="cursor-pointer hover:bg-rose-50/40"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{job.postName}</div>
                        <div className="text-xs text-slate-500">{job.organizationName}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {TRACK_LABELS[job.sectorTrack]}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {LICENSE_LABELS[job.licenseBody]}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <div>{job.workLocation || 'N/A'}</div>
                        <div className="text-[11px] text-slate-500">
                          {job.hiringMode.replaceAll('_', ' ')}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {new Date(job.closingDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Status for ${job.postName}`}
                          value={job.status}
                          onChange={(e) =>
                            handleStatusChange(job.id, e.target.value as HealthcareJobStatus)
                          }
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusInfo.pill}`}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label={`Edit ${job.postName}`}
                          onClick={() => {
                            setEditing(job);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <HealthcareJobModal
        open={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          invalidateCache(HEALTHCARE_CACHE_KEY);
          loadJobs({ force: true });
        }}
      />

      <HealthcareJobDetailModal
        job={viewing}
        onClose={() => setViewing(null)}
        onEdit={(job) => {
          setEditing(job);
          setModalOpen(true);
        }}
        onDelete={handleDelete}
      />

      <ShareApplicationsModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        category="HEALTHCARE"
        healthcareJobs={jobs}
      />
    </AppShell>
  );
}
