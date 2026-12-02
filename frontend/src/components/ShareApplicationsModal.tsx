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
import { Application, ShareLinkItem, SharePermission, ShareScope } from '@/types';

interface ShareApplicationsModalProps {
  open: boolean;
  applications: Application[];
  preselectedIds: string[];
  onClose: () => void;
}

export function ShareApplicationsModal({
  open,
  applications,
  preselectedIds,
  onClose,
}: ShareApplicationsModalProps) {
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
      setError('Please select at least one application to share.');
      return;
    }

    setCreating(true);
    try {
      const res = await api.post('/shares', {
        title: title.trim() || undefined,
        scope,
        permission,
        ...(scope === 'SELECTED' ? { applicationIds: selectedIds } : {}),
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
              Share Job Applications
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
              placeholder="e.g., My 2026 Frontend Job Search"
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
                  All Applications ({applications.length})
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
                Choose applications to include:
              </p>
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2.5">
                {applications.length === 0 ? (
                  <p className="text-xs text-slate-500">No applications available.</p>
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
          <h3 className="text-sm font-semibold text-slate-900">Your Active Share Links</h3>
          {links.length === 0 ? (
            <p className="text-xs text-slate-500">
              You haven&apos;t created any share links yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {link.title || (link.scope === 'ALL' ? 'All Applications' : 'Selected Applications')}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {link.scope === 'ALL'
                          ? 'All'
                          : `${link._count?.applications ?? 0} selected`}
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
