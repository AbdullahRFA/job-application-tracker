'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowRight,
  Banknote,
  Briefcase,
  Calendar,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api, getApiErrorMessage } from '@/lib/api';
import { CountdownBadge } from '@/components/CountdownBadge';
import { ApplicationModal } from '@/components/ApplicationModal';
import { ApplicationDetailModal } from '@/components/ApplicationDetailModal';
import {
  Application,
  ApplicationStatus,
  CompanyTier,
  PublicOwnerProfile,
  SharePermission,
  ShareScope,
} from '@/types';

interface SharedPayload {
  share: {
    id: string;
    token: string;
    title: string | null;
    scope: ShareScope;
    permission: SharePermission;
    createdAt: string;
  };
  owner: PublicOwnerProfile;
  applications: Application[];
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
  { value: 'INTERVIEW_SCHEDULED', label: 'Interview Scheduled', pill: 'border-purple-200 bg-purple-50 text-purple-700' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received', pill: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'REJECTED', label: 'Rejected', pill: 'border-rose-200 bg-rose-50 text-rose-700' },
  { value: 'WITHDRAWN', label: 'Withdrawn', pill: 'border-zinc-200 bg-zinc-100 text-zinc-600' },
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
                <div className="h-20 sm:h-24 bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500" />
                <div className="px-4 pb-5 sm:px-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between -mt-10 sm:-mt-11">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4 min-w-0 flex-1">
                      {data.owner.avatarUrl ? (
                        <img
                          src={data.owner.avatarUrl}
                          alt={data.owner.name}
                          className="h-20 w-20 shrink-0 rounded-full border-4 border-white object-cover shadow-md bg-white"
                        />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-white bg-indigo-100 text-2xl font-bold text-indigo-700 shadow-md">
                          {data.owner.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1 sm:pb-1">
                        <h1 className="truncate text-xl font-bold text-slate-900">{data.owner.name}</h1>
                        {data.owner.headline && (
                          <p className="line-clamp-2 break-words text-sm text-slate-600">
                            {data.owner.headline}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                    {data.share.title || `${data.owner.name}'s Shared Job Applications`}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Showing {data.applications.length} application(s)
                  </p>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingApp(null);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <Plus className="h-4 w-4" />
                    Add Application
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

              {data.applications.length === 0 ? (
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

      {canEdit && (
        <ApplicationModal
          open={modalOpen}
          initial={editingApp}
          shareToken={token}
          onClose={() => setModalOpen(false)}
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
