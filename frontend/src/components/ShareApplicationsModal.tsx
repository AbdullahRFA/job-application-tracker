'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  Link2,
  Pencil,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  Application,
  AutonomousJobApplication,
  BankJobApplication,
  CorporateJobApplication,
  DefenseJobApplication,
  GovtJobApplication,
  HealthcareJobApplication,
  MediaAviationJobApplication,
  NgoJobApplication,
  ResearchApplication,
  RmgJobApplication,
  ShareCategory,
  ShareLinkItem,
  SharePermission,
  ShareScope,
  UniversityJobApplication,
} from '@/types';

interface ShareApplicationsModalProps {
  open: boolean;
  category?: ShareCategory;
  applications?: Application[];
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
  preselectedIds?: string[];
  onClose: () => void;
}

export function ShareApplicationsModal({
  open,
  category = 'TECH',
  applications = [],
  govtJobs = [],
  universityJobs = [],
  bankJobs = [],
  ngoJobs = [],
  corporateJobs = [],
  defenseJobs = [],
  healthcareJobs = [],
  rmgJobs = [],
  autonomousJobs = [],
  mediaAviationJobs = [],
  researchApps = [],
  preselectedIds = [],
  onClose,
}: ShareApplicationsModalProps) {
  const isGovt = category === 'GOVT';
  const isUniv = category === 'UNIVERSITY';
  const isBank = category === 'BANK';
  const isNgo = category === 'NGO';
  const isCorp = category === 'CORPORATE';
  const isDef = category === 'DEFENSE';
  const isHealthcare = category === 'HEALTHCARE';
  const isRmg = category === 'RMG';
  const isAuto = category === 'AUTONOMOUS';
  const isMediaAviation = category === 'MEDIA_AVIATION';
  const isResearch = category === 'RESEARCH';
  const totalCount = isGovt
    ? govtJobs.length
    : isUniv
      ? universityJobs.length
      : isBank
        ? bankJobs.length
        : isNgo
          ? ngoJobs.length
          : isCorp
            ? corporateJobs.length
            : isDef
              ? defenseJobs.length
              : isHealthcare
                ? healthcareJobs.length
              : isRmg
                ? rmgJobs.length
              : isAuto
                ? autonomousJobs.length
              : isMediaAviation
                ? mediaAviationJobs.length
              : isResearch
                ? researchApps.length
                : applications.length;
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState<ShareScope>('ALL');
  const [permission, setPermission] = useState<SharePermission>('VIEW');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [links, setLinks] = useState<ShareLinkItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadLinks = useCallback(async () => {
    try {
      const res = await api.get('/shares');
      setLinks(res.data.data.items);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    if (open) {
      setError(null);
      setTitle('');
      if (preselectedIds.length > 0) {
        setScope('SELECTED');
        setSelectedIds(preselectedIds);
      } else {
        setScope('ALL');
        setSelectedIds([]);
      }
      loadLinks();
    }
  }, [open, preselectedIds, loadLinks]);

  if (!open) return null;

  const getShareUrl = (token: string) => {
    if (typeof window === 'undefined') return `/shared/${token}`;
    return `${window.location.origin}/shared/${token}`;
  };

  const handleCopy = async (id: string, token: string) => {
    try {
      await navigator.clipboard.writeText(getShareUrl(token));
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback
    }
  };

  const toggleAppId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (scope === 'SELECTED' && selectedIds.length === 0) {
      setError(
        `Please select at least one ${
          isGovt
            ? 'govt job circular'
            : isUniv
              ? 'university job circular'
              : isBank
                ? 'bank job circular'
                : isNgo
                  ? 'NGO/INGO job circular'
                  : isCorp
                    ? 'corporate/MNC job circular'
                    : isDef
                      ? 'defense/law enforcement circular'
                      : isHealthcare
                        ? 'healthcare/pharma circular'
                      : isRmg
                        ? 'RMG/Textile circular'
                      : isAuto
                        ? 'autonomous/utility circular'
                      : isMediaAviation
                        ? 'media/aviation/hospitality circular'
                      : isResearch
                        ? 'research/thesis/PhD entry'
                        : 'application'
        } to share.`
      );
      return;
    }

    setCreating(true);
    try {
      const res = await api.post('/shares', {
        title: title.trim() || undefined,
        category,
        scope,
        permission,
        ...(scope === 'SELECTED'
          ? isGovt
            ? { govtJobIds: selectedIds }
            : isUniv
              ? { universityJobIds: selectedIds }
              : isBank
                ? { bankJobIds: selectedIds }
                : isNgo
                  ? { ngoJobIds: selectedIds }
                  : isCorp
                    ? { corporateJobIds: selectedIds }
                    : isDef
                      ? { defenseJobIds: selectedIds }
                      : isHealthcare
                        ? { healthcareJobIds: selectedIds }
                      : isRmg
                        ? { rmgJobIds: selectedIds }
                      : isAuto
                        ? { autonomousJobIds: selectedIds }
                      : isMediaAviation
                        ? { mediaAviationJobIds: selectedIds }
                      : isResearch
                        ? { researchAppIds: selectedIds }
                        : { applicationIds: selectedIds }
          : {}),
      });
      const created = res.data.data.shareLink as ShareLinkItem;
      setLinks((prev) => [created, ...prev]);
      setTitle('');
      await handleCopy(created.id, created.token);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create share link'));
    } finally {
      setCreating(false);
    }
  };

  const handleTogglePermission = async (link: ShareLinkItem) => {
    const nextPerm: SharePermission = link.permission === 'VIEW' ? 'EDIT' : 'VIEW';
    try {
      const res = await api.patch(`/shares/${link.id}`, { permission: nextPerm });
      const updated = res.data.data.shareLink as ShareLinkItem;
      setLinks((prev) => prev.map((l) => (l.id === link.id ? updated : l)));
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteLink = async (id: string) => {
    try {
      await api.delete(`/shares/${id}`);
      setLinks((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-6"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-indigo-600" />
            <h2 id="share-modal-title" className="text-lg font-semibold text-slate-900">
              {isGovt
                ? 'Share Govt Job Circulars'
                : isUniv
                  ? 'Share University Job Circulars'
                  : isBank
                    ? 'Share Bank Job Circulars'
                    : isNgo
                      ? 'Share NGO / INGO / UN Circulars'
                      : isCorp
                        ? 'Share Corporate / FMCG / MNC Circulars'
                        : isDef
                          ? 'Share Defense & Law Enforcement Circulars'
                          : 'Share Job Applications'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close share modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div>
            <label htmlFor="shareTitle" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Share Title (Optional)
            </label>
            <input
              id="shareTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isGovt
                  ? 'e.g., My 2026 BCS & Ministry Circulars'
                  : isUniv
                    ? 'e.g., My 2026 Lecturer & Faculty Circulars'
                    : isBank
                      ? 'e.g., My 2026 BB BSC & Private Bank Circulars'
                      : isNgo
                        ? 'e.g., My 2026 MEAL & INGO Circulars'
                        : isCorp
                          ? 'e.g., My 2026 Unilever UFLP & FMCG Circulars'
                          : isDef
                            ? 'e.g., My 2026 BMA & Police SI Circulars'
                            : 'e.g., My 2026 Frontend Job Search'
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">What to Share</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScope('ALL')}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    scope === 'ALL'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {isGovt || isUniv || isBank || isNgo || isCorp || isDef
                    ? `All Circulars (${totalCount})`
                    : `All Applications (${totalCount})`}
                </button>
                <button
                  type="button"
                  onClick={() => setScope('SELECTED')}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    scope === 'SELECTED'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  Select Specific ({selectedIds.length})
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">Access Permission</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPermission('VIEW')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    permission === 'VIEW'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Viewer Only
                </button>
                <button
                  type="button"
                  onClick={() => setPermission('EDIT')}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    permission === 'EDIT'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Can Edit
                </button>
              </div>
            </div>
          </div>

          {scope === 'SELECTED' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                {isGovt
                  ? 'Choose govt job circulars to include:'
                  : isUniv
                    ? 'Choose university job circulars to include:'
                    : isBank
                      ? 'Choose bank job circulars to include:'
                      : isNgo
                        ? 'Choose NGO/INGO job circulars to include:'
                        : isCorp
                          ? 'Choose corporate/MNC job circulars to include:'
                          : isDef
                            ? 'Choose defense/law enforcement circulars to include:'
                            : isHealthcare
                              ? 'Choose healthcare/pharma circulars to include:'
                            : isRmg
                              ? 'Choose RMG/Textile circulars to include:'
                            : isAuto
                              ? 'Choose autonomous/utility circulars to include:'
                            : isMediaAviation
                              ? 'Choose media/aviation/hospitality circulars to include:'
                            : isResearch
                              ? 'Choose research/thesis/PhD entries to include:'
                              : 'Choose applications to include:'}
              </p>
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2.5">
                {totalCount === 0 ? (
                  <p className="text-xs text-slate-500">
                    {isGovt
                      ? 'No govt job circulars available.'
                      : isUniv
                        ? 'No university job circulars available.'
                        : isBank
                          ? 'No bank job circulars available.'
                          : isNgo
                            ? 'No NGO/INGO job circulars available.'
                            : isCorp
                              ? 'No corporate/MNC job circulars available.'
                              : isDef
                                ? 'No defense/law enforcement circulars available.'
                                : isHealthcare
                                  ? 'No healthcare/pharma circulars available.'
                                  : isRmg
                                    ? 'No RMG/Textile circulars available.'
                                    : isAuto
                                      ? 'No autonomous/utility circulars available.'
                                      : isMediaAviation
                                        ? 'No media/aviation/hospitality circulars available.'
                                        : isResearch
                                          ? 'No research/thesis/PhD entries available.'
                                          : 'No applications available.'}
                  </p>
                ) : isHealthcare ? (
                  healthcareJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.organizationName}</span>
                    </label>
                  ))
                ) : isMediaAviation ? (
                  mediaAviationJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.organizationName}</span>
                    </label>
                  ))
                ) : isResearch ? (
                  researchApps.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleAppId(item.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{item.projectTitle}</span>
                      <span className="text-slate-500">— {item.institutionName}</span>
                    </label>
                  ))
                ) : isAuto ? (
                  autonomousJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.organizationName}</span>
                    </label>
                  ))
                ) : isRmg ? (
                  rmgJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.companyName}</span>
                    </label>
                  ))

                ) : isDef ? (
                  defenseJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postOrCourseName}</span>
                      <span className="text-slate-500">— {job.forceName}</span>
                    </label>
                  ))
                ) : isCorp ? (
                  corporateJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.companyName}</span>
                    </label>
                  ))
                ) : isNgo ? (
                  ngoJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.organizationName}</span>
                    </label>
                  ))
                ) : isBank ? (
                  bankJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.bankName}</span>
                    </label>
                  ))
                ) : isGovt ? (
                  govtJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.ministryOrDept}</span>
                    </label>
                  ))
                ) : isUniv ? (
                  universityJobs.map((job) => (
                    <label
                      key={job.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(job.id)}
                        onChange={() => toggleAppId(job.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{job.postName}</span>
                      <span className="text-slate-500">— {job.universityName}</span>
                    </label>
                  ))
                ) : (
                  applications.map((app) => (
                    <label
                      key={app.id}
                      className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(app.id)}
                        onChange={() => toggleAppId(app.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-semibold text-slate-900">{app.companyName}</span>
                      <span className="text-slate-500">— {app.jobRole}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={creating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Link2 className="h-4 w-4" />
            {creating ? 'Generating Link...' : 'Generate & Copy Share Link'}
          </button>
        </form>

        {/* Active Share Links */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            {isGovt
              ? 'Your Active Govt Job Share Links'
              : isUniv
                ? 'Your Active University Job Share Links'
                : isBank
                  ? 'Your Active Bank Job Share Links'
                  : isNgo
                    ? 'Your Active NGO/INGO Share Links'
                    : isCorp
                      ? 'Your Active Corporate/MNC Share Links'
                      : isDef
                        ? 'Your Active Defense & Forces Share Links'
                        : 'Your Active Share Links'}
          </h3>
          {links.filter((l) => (l.category || 'TECH') === category).length === 0 ? (
            <p className="text-xs text-slate-500">
              You haven&apos;t created any{' '}
              {isGovt
                ? 'govt job '
                : isUniv
                  ? 'university job '
                  : isBank
                    ? 'bank job '
                    : isNgo
                      ? 'NGO/INGO '
                      : isCorp
                        ? 'corporate/MNC '
                        : isDef
                          ? 'defense/law enforcement '
                          : isHealthcare
                            ? 'healthcare/pharma '
                          : isRmg
                            ? 'RMG/Textile '
                          : isAuto
                            ? 'autonomous/utility '
                          : isMediaAviation
                            ? 'media/aviation/hospitality '
                          : isResearch
                            ? 'research/thesis/PhD '
                            : ''}
              share links yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {links
                .filter((l) => (l.category || 'TECH') === category)
                .map((link) => (
                <div
                  key={link.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {link.title ||
                          (link.scope === 'ALL'
                            ? isGovt
                              ? 'All Govt Circulars'
                              : isUniv
                                ? 'All University Circulars'
                                : isBank
                                  ? 'All Bank Circulars'
                                  : isNgo
                                    ? 'All NGO/INGO Circulars'
                                    : isCorp
                                      ? 'All Corporate/MNC Circulars'
                                      : isDef
                                        ? 'All Defense & Forces Circulars'
                                        : isHealthcare
                                          ? 'All Healthcare & Pharma Circulars'
                                        : isRmg
                                          ? 'All RMG & Textile Circulars'
                                        : isAuto
                                          ? 'All Autonomous & Utility Circulars'
                                        : isMediaAviation
                                          ? 'All Media, Aviation & Hotel Circulars'
                                        : isResearch
                                          ? 'All Research, Thesis & PhD Entries'
                                          : 'All Applications'
                            : isGovt
                              ? 'Selected Govt Circulars'
                              : isUniv
                                ? 'Selected University Circulars'
                                : isBank
                                  ? 'Selected Bank Circulars'
                                  : isNgo
                                    ? 'Selected NGO/INGO Circulars'
                                    : isCorp
                                      ? 'Selected Corporate/MNC Circulars'
                                      : isDef
                                        ? 'Selected Defense & Forces Circulars'
                                        : isHealthcare
                                          ? 'Selected Healthcare & Pharma Circulars'
                                        : isRmg
                                          ? 'Selected RMG & Textile Circulars'
                                        : isAuto
                                          ? 'Selected Autonomous & Utility Circulars'
                                        : isMediaAviation
                                          ? 'Selected Media, Aviation & Hotel Circulars'
                                        : isResearch
                                          ? 'Selected Research, Thesis & PhD Entries'
                                          : 'Selected Applications')}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {link.scope === 'ALL'
                          ? 'All'
                          : `${
                              (isGovt
                                ? link._count?.govtJobs
                                : isUniv
                                  ? link._count?.universityJobs
                                  : isBank
                                    ? link._count?.bankJobs
                                    : isNgo
                                      ? link._count?.ngoJobs
                                      : isCorp
                                        ? link._count?.corporateJobs
                                        : isDef
                                          ? link._count?.defenseJobs
                                          : isHealthcare
                                            ? link._count?.healthcareJobs
                                          : isRmg
                                            ? link._count?.rmgJobs
                                          : isAuto
                                            ? link._count?.autonomousJobs
                                          : isMediaAviation
                                            ? link._count?.mediaAviationJobs
                                          : isResearch
                                            ? link._count?.researchApps
                                            : link._count?.applications) ?? 0
                            } selected`}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          link.permission === 'EDIT'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        {link.permission === 'EDIT' ? 'Can Edit' : 'Viewer Only'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Users className="h-3 w-3" />
                        {link._count?.connections ?? 0} connected
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                        <Eye className="h-3 w-3 text-indigo-500" />
                        {link.visitCount ?? 0} visits
                      </span>
                    </div>
                    <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                      {getShareUrl(link.token)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePermission(link)}
                      title="Toggle Viewer / Editor permission"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {link.permission === 'EDIT' ? 'Set View-Only' : 'Allow Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(link.id, link.token)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      {copiedId === link.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Revoke share link"
                      onClick={() => handleDeleteLink(link.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
