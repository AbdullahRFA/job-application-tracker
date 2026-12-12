'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  Link2,
  MapPin,
  PauseCircle,
  Pencil,
  PlayCircle,
  Trash2,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { api, getApiErrorMessage } from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import { isTrackerEnabled } from '@/lib/trackers';
import { ConnectedViewerItem, ShareCategory, ShareConnectionItem, ShareLinkItem, SharePermission } from '@/types';

function CategoryBadge({ category }: { category?: ShareCategory }) {
  if (category === 'GOVT') {
    return (
      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">
        Govt
      </span>
    );
  }
  if (category === 'UNIVERSITY') {
    return (
      <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700 ring-1 ring-violet-200">
        Univ
      </span>
    );
  }
  if (category === 'BANK') {
    return (
      <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 ring-1 ring-amber-200">
        Bank
      </span>
    );
  }
  if (category === 'NGO') {
    return (
      <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-800 ring-1 ring-teal-200">
        NGO
      </span>
    );
  }
  if (category === 'CORPORATE') {
    return (
      <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-800 ring-1 ring-sky-200">
        Corp
      </span>
    );
  }
  if (category === 'DEFENSE') {
    return (
      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800 ring-1 ring-emerald-200">
        Defense
      </span>
    );
  }
  if (category === 'HEALTHCARE') {
    return (
      <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-800 ring-1 ring-rose-200">
        Healthcare
      </span>
    );
  }
  if (category === 'RMG') {
    return (
      <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-orange-800 ring-1 ring-orange-200">
        RMG
      </span>
    );
  }
  if (category === 'AUTONOMOUS') {
    return (
      <span className="shrink-0 rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cyan-800 ring-1 ring-cyan-200">
        Utility
      </span>
    );
  }
  if (category === 'MEDIA_AVIATION') {
    return (
      <span className="shrink-0 rounded-full bg-fuchsia-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-fuchsia-800 ring-1 ring-fuchsia-200">
        Media/Avn
      </span>
    );
  }
  if (category === 'RESEARCH') {
    return (
      <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-800 ring-1 ring-indigo-200">
        Research
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700 ring-1 ring-indigo-200">
      Tech
    </span>
  );
}

const SHARED_WITH_ME_CACHE_KEY = 'shared_with_me_bundle';

interface SharedWithMeBundle {
  connections: ShareConnectionItem[];
  connectedViewers: ConnectedViewerItem[];
  myLinks: ShareLinkItem[];
}

export default function SharedWithMePage() {
  const { user } = useAuth();
  const initialBundle = getCached<SharedWithMeBundle>(SHARED_WITH_ME_CACHE_KEY);
  const [tab, setTab] = useState<'with-me' | 'connected'>('with-me');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ShareCategory>('ALL');
  const [connections, setConnections] = useState<ShareConnectionItem[]>(
    () => initialBundle?.connections ?? []
  );
  const [connectedViewers, setConnectedViewers] = useState<ConnectedViewerItem[]>(
    () => initialBundle?.connectedViewers ?? []
  );
  const [myLinks, setMyLinks] = useState<ShareLinkItem[]>(
    () => initialBundle?.myLinks ?? []
  );
  const [loading, setLoading] = useState(() => !initialBundle);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get('/shares/with-me'),
      api.get('/shares/connections'),
      api.get('/shares'),
    ])
      .then(([withMeRes, viewersRes, linksRes]) => {
        const nextConnections = withMeRes.data.data.items;
        const nextViewers = viewersRes.data.data.items;
        const nextLinks = linksRes.data.data.items;
        setConnections(nextConnections);
        setConnectedViewers(nextViewers);
        setMyLinks(nextLinks);
        setCached<SharedWithMeBundle>(SHARED_WITH_ME_CACHE_KEY, {
          connections: nextConnections,
          connectedViewers: nextViewers,
          myLinks: nextLinks,
        });
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load shared connections')))
      .finally(() => setLoading(false));
  }, []);

  const getShareUrl = (token: string) => {
    if (typeof window === 'undefined') return `/shared/${token}`;
    return `${window.location.origin}/shared/${token}`;
  };

  const handleCopyLink = async (id: string, token: string) => {
    try {
      await navigator.clipboard.writeText(getShareUrl(token));
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleTogglePermission = async (link: ShareLinkItem) => {
    const nextPerm: SharePermission = link.permission === 'VIEW' ? 'EDIT' : 'VIEW';
    setError(null);
    const prevLinks = myLinks;
    const prevViewers = connectedViewers;
    const nextLinks = myLinks.map((l) => (l.id === link.id ? { ...l, permission: nextPerm } : l));
    const nextViewers = connectedViewers.map((cv) =>
      cv.shareLink.id === link.id
        ? { ...cv, shareLink: { ...cv.shareLink, permission: nextPerm } }
        : cv
    );
    setMyLinks(nextLinks);
    setConnectedViewers(nextViewers);
    setCached<SharedWithMeBundle>(SHARED_WITH_ME_CACHE_KEY, {
      connections,
      connectedViewers: nextViewers,
      myLinks: nextLinks,
    });
    setNotice(`Access updated to ${nextPerm === 'EDIT' ? 'Can Edit' : 'Viewer Only'}.`);
    try {
      const res = await api.patch(`/shares/${link.id}`, { permission: nextPerm });
      const updated = res.data.data.shareLink as ShareLinkItem;
      setMyLinks((prev) => prev.map((l) => (l.id === link.id ? updated : l)));
    } catch (err) {
      setMyLinks(prevLinks);
      setConnectedViewers(prevViewers);
      setCached<SharedWithMeBundle>(SHARED_WITH_ME_CACHE_KEY, {
        connections,
        connectedViewers: prevViewers,
        myLinks: prevLinks,
      });
      setNotice(null);
      setError(getApiErrorMessage(err, 'Failed to update access control'));
    }
  };

  const handleToggleActive = async (link: ShareLinkItem) => {
    const nextActive = !link.isActive;
    setError(null);
    const prevLinks = myLinks;
    const nextLinks = myLinks.map((l) => (l.id === link.id ? { ...l, isActive: nextActive } : l));
    setMyLinks(nextLinks);
    setCached<SharedWithMeBundle>(SHARED_WITH_ME_CACHE_KEY, {
      connections,
      connectedViewers,
      myLinks: nextLinks,
    });
    setNotice(nextActive ? 'Share link reactivated.' : 'Share link cancelled / paused.');
    try {
      const res = await api.patch(`/shares/${link.id}`, { isActive: nextActive });
      const updated = res.data.data.shareLink as ShareLinkItem;
      setMyLinks((prev) => prev.map((l) => (l.id === link.id ? updated : l)));
    } catch (err) {
      setMyLinks(prevLinks);
      setCached<SharedWithMeBundle>(SHARED_WITH_ME_CACHE_KEY, {
        connections,
        connectedViewers,
        myLinks: prevLinks,
      });
      setNotice(null);
      setError(getApiErrorMessage(err, 'Failed to update share link status'));
    }
  };

  const handleDeleteLink = async (link: ShareLinkItem) => {
    if (!window.confirm('Delete this share link permanently? Connected users will lose access.')) {
      return;
    }
    setError(null);
    const prevLinks = myLinks;
    const prevViewers = connectedViewers;
    const nextLinks = myLinks.filter((l) => l.id !== link.id);
    const nextViewers = connectedViewers.filter((cv) => cv.shareLink.id !== link.id);
    setMyLinks(nextLinks);
    setConnectedViewers(nextViewers);
    setCached<SharedWithMeBundle>(SHARED_WITH_ME_CACHE_KEY, {
      connections,
      connectedViewers: nextViewers,
      myLinks: nextLinks,
    });
    setNotice('Share link deleted.');
    try {
      await api.delete(`/shares/${link.id}`);
    } catch (err) {
      setMyLinks(prevLinks);
      setConnectedViewers(prevViewers);
      setCached<SharedWithMeBundle>(SHARED_WITH_ME_CACHE_KEY, {
        connections,
        connectedViewers: prevViewers,
        myLinks: prevLinks,
      });
      setNotice(null);
      setError(getApiErrorMessage(err, 'Failed to delete share link'));
    }
  };

  const filteredConnections = React.useMemo(
    () =>
      categoryFilter === 'ALL'
        ? connections
        : connections.filter((c) => (c.shareLink.category || 'TECH') === categoryFilter),
    [connections, categoryFilter]
  );

  const filteredConnectedViewers = React.useMemo(
    () =>
      categoryFilter === 'ALL'
        ? connectedViewers
        : connectedViewers.filter((cv) => (cv.shareLink.category || 'TECH') === categoryFilter),
    [connectedViewers, categoryFilter]
  );

  const filteredMyLinks = React.useMemo(
    () =>
      categoryFilter === 'ALL'
        ? myLinks
        : myLinks.filter((l) => (l.category || 'TECH') === categoryFilter),
    [myLinks, categoryFilter]
  );

  const activeLinksCount = filteredMyLinks.filter((l) => l.isActive).length;
  const totalLinkVisits = filteredMyLinks.reduce((sum, l) => sum + (l.visitCount ?? 0), 0);

  const groupedWithMe = React.useMemo(() => {
    const map = new Map<
      string,
      { owner: ShareConnectionItem['owner']; items: ShareConnectionItem[]; latestAccess: string }
    >();
    for (const conn of filteredConnections) {
      const existing = map.get(conn.owner.id);
      if (existing) {
        existing.items.push(conn);
        if (conn.lastAccessedAt > existing.latestAccess) {
          existing.latestAccess = conn.lastAccessedAt;
        }
      } else {
        map.set(conn.owner.id, {
          owner: conn.owner,
          items: [conn],
          latestAccess: conn.lastAccessedAt,
        });
      }
    }
    return Array.from(map.values());
  }, [filteredConnections]);

  const groupedConnectedViewers = React.useMemo(() => {
    const map = new Map<
      string,
      {
        viewer: ConnectedViewerItem['viewer'];
        items: ConnectedViewerItem[];
        totalVisits: number;
        latestAccess: string;
      }
    >();
    for (const item of filteredConnectedViewers) {
      const existing = map.get(item.viewer.id);
      if (existing) {
        existing.items.push(item);
        existing.totalVisits += item.visitCount;
        if (item.lastAccessedAt > existing.latestAccess) {
          existing.latestAccess = item.lastAccessedAt;
        }
      } else {
        map.set(item.viewer.id, {
          viewer: item.viewer,
          items: [item],
          totalVisits: item.visitCount,
          latestAccess: item.lastAccessedAt,
        });
      }
    }
    return Array.from(map.values());
  }, [filteredConnectedViewers]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Shared &amp; Connected</h1>
            <p className="text-sm text-slate-600">
              View Technical, Govt, University, Bank, NGO/INGO, Corporate/MNC, Defense, Healthcare/Pharma, RMG/Textile, Autonomous/Utility, Media/Aviation/Hotel &amp; Research/Thesis/PhD entries shared with you, manage your share links, and see connected users.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter Buttons */}
            <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs" role="group" aria-label="Filter by job category">
              {(
                [
                  { value: 'ALL', label: 'All' },
                  { value: 'TECH', label: 'Technical Jobs' },
                  { value: 'GOVT', label: 'Govt Jobs' },
                  { value: 'UNIVERSITY', label: 'University Jobs' },
                  { value: 'BANK', label: 'Bank Jobs' },
                  { value: 'NGO', label: 'NGO / INGO' },
                  { value: 'CORPORATE', label: 'Corporate / MNC' },
                  { value: 'DEFENSE', label: 'Defense & Forces' },
                  { value: 'HEALTHCARE', label: 'Healthcare & Pharma' },
                  { value: 'RMG', label: 'RMG & Textile' },
                  { value: 'AUTONOMOUS', label: 'Autonomous & Utility' },
                  { value: 'MEDIA_AVIATION', label: 'Media, Aviation & Hotel' },
                  { value: 'RESEARCH', label: 'Research, Thesis & PhD' },
                ] as const
              )
                .filter((opt) => opt.value === 'ALL' || isTrackerEnabled(user, opt.value))
                .map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setCategoryFilter(opt.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    categoryFilter === opt.value
                      ? opt.value === 'GOVT'
                        ? 'bg-emerald-600 text-white'
                        : opt.value === 'UNIVERSITY'
                          ? 'bg-violet-600 text-white'
                          : opt.value === 'BANK'
                            ? 'bg-amber-600 text-white'
                            : opt.value === 'NGO'
                              ? 'bg-teal-600 text-white'
                              : opt.value === 'CORPORATE'
                                ? 'bg-sky-600 text-white'
                                : opt.value === 'DEFENSE'
                                  ? 'bg-emerald-800 text-white'
                                  : opt.value === 'HEALTHCARE'
                                    ? 'bg-rose-600 text-white'
                                  : opt.value === 'RMG'
                                    ? 'bg-orange-600 text-white'
                                  : opt.value === 'AUTONOMOUS'
                                    ? 'bg-cyan-600 text-white'
                                  : opt.value === 'MEDIA_AVIATION'
                                    ? 'bg-fuchsia-600 text-white'
                                  : opt.value === 'RESEARCH'
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setTab('with-me')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'with-me'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Shared With Me ({groupedWithMe.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('connected')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'connected'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Connected Users ({groupedConnectedViewers.length})
            </button>
          </div>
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : tab === 'with-me' ? (
          filteredConnections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Users className="mx-auto h-10 w-10 text-slate-400" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                {categoryFilter === 'ALL'
                  ? 'No shared profiles yet'
                  : `No ${categoryFilter === 'GOVT' ? 'Govt Job' : 'Technical Job'} shares yet`}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                When someone shares their JobTrack link with you and you open it while signed in,
                they will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {groupedWithMe.map((group) => (
                <div
                  key={group.owner.id}
                  className="min-w-0 overflow-hidden flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs"
                >
                  <div className="space-y-3 min-w-0">
                    <div className="flex items-start gap-3 min-w-0">
                      {group.owner.avatarUrl ? (
                        <img
                          src={group.owner.avatarUrl}
                          alt={group.owner.name}
                          className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-indigo-100"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-base font-bold text-indigo-700">
                          {group.owner.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-bold text-slate-900">
                          {group.owner.name}
                        </h2>
                        <p className="line-clamp-2 break-words text-xs text-slate-600">
                          {group.owner.headline || 'Job Seeker on JobTrack'}
                        </p>
                        {group.owner.locationName && (
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                            <MapPin className="h-3 w-3 shrink-0 text-indigo-500" />
                            <span className="truncate">{group.owner.locationName}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Shared Links ({group.items.length})
                      </p>
                      {group.items.map((conn) => (
                        <Link
                          key={conn.id}
                          href={`/shared/${conn.shareLink.token}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CategoryBadge category={conn.shareLink.category} />
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                conn.shareLink.permission === 'EDIT'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-indigo-50 text-indigo-700'
                              }`}
                            >
                              {conn.shareLink.permission === 'EDIT' ? (
                                <>
                                  <Pencil className="h-2.5 w-2.5" /> Editor
                                </>
                              ) : (
                                <>
                                  <Eye className="h-2.5 w-2.5" /> Viewer
                                </>
                              )}
                            </span>
                            <span className="truncate font-medium text-slate-800">
                              {conn.shareLink.title ||
                                (conn.shareLink.scope === 'ALL'
                                  ? conn.shareLink.category === 'GOVT'
                                    ? 'All Govt Circulars'
                                    : conn.shareLink.category === 'UNIVERSITY'
                                      ? 'All University Circulars'
                                      : conn.shareLink.category === 'BANK'
                                        ? 'All Bank Circulars'
                                        : conn.shareLink.category === 'NGO'
                                          ? 'All NGO/INGO Circulars'
                                          : conn.shareLink.category === 'CORPORATE'
                                            ? 'All Corporate/MNC Circulars'
                                            : conn.shareLink.category === 'DEFENSE'
                                              ? 'All Defense & Forces Circulars'
                                              : conn.shareLink.category === 'HEALTHCARE'
                                                ? 'All Healthcare & Pharma Circulars'
                                              : conn.shareLink.category === 'RMG'
                                                ? 'All RMG & Textile Circulars'
                                              : conn.shareLink.category === 'AUTONOMOUS'
                                                ? 'All Autonomous & Utility Circulars'
                                              : conn.shareLink.category === 'MEDIA_AVIATION'
                                                ? 'All Media, Aviation & Hotel Circulars'
                                              : conn.shareLink.category === 'RESEARCH'
                                                ? 'All Research, Thesis & PhD Entries'
                                                : 'All Applications'
                                  : `${
                                      (conn.shareLink.category === 'GOVT'
                                        ? conn.shareLink._count?.govtJobs
                                        : conn.shareLink.category === 'UNIVERSITY'
                                          ? conn.shareLink._count?.universityJobs
                                          : conn.shareLink.category === 'BANK'
                                            ? conn.shareLink._count?.bankJobs
                                            : conn.shareLink.category === 'NGO'
                                              ? conn.shareLink._count?.ngoJobs
                                              : conn.shareLink.category === 'CORPORATE'
                                                ? conn.shareLink._count?.corporateJobs
                                                : conn.shareLink.category === 'DEFENSE'
                                                  ? conn.shareLink._count?.defenseJobs
                                                  : conn.shareLink.category === 'HEALTHCARE'
                                                    ? conn.shareLink._count?.healthcareJobs
                                                  : conn.shareLink.category === 'RMG'
                                                    ? conn.shareLink._count?.rmgJobs
                                                  : conn.shareLink.category === 'AUTONOMOUS'
                                                    ? conn.shareLink._count?.autonomousJobs
                                                  : conn.shareLink.category === 'MEDIA_AVIATION'
                                                    ? conn.shareLink._count?.mediaAviationJobs
                                                  : conn.shareLink.category === 'RESEARCH'
                                                    ? conn.shareLink._count?.researchApps
                                                    : conn.shareLink._count?.applications) ?? 0
                                    } Selected`)}
                            </span>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>Last viewed {new Date(group.latestAccess).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-6">
            {/* Share Link Visits Summary */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Active Share Links</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{activeLinksCount}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Connected Users</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{groupedConnectedViewers.length}</p>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Total Page Visits</p>
                <p className="mt-1 text-2xl font-bold text-indigo-600">{totalLinkVisits}</p>
              </div>
            </div>

            {/* Manage My Share Links (Cancel / Reactivate / Modify Access / Delete) */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Link2 className="h-4 w-4 text-indigo-600" />
                  Manage Your Share Links
                </h2>
                <Link
                  href="/applications"
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  + Create New Share Link
                </Link>
              </div>

              {filteredMyLinks.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {categoryFilter === 'ALL'
                    ? "You haven't created any share links yet. Go to Applications or Govt Jobs and click Share."
                    : `No ${
                        (
                          {
                            TECH: 'Technical Job',
                            GOVT: 'Govt Job',
                            UNIVERSITY: 'University Job',
                            BANK: 'Bank Job',
                            NGO: 'NGO / INGO',
                            CORPORATE: 'Corporate / MNC',
                            DEFENSE: 'Defense & Forces',
                            HEALTHCARE: 'Healthcare & Pharma',
                            RMG: 'RMG & Textile',
                            AUTONOMOUS: 'Autonomous & Utility',
                            MEDIA_AVIATION: 'Media, Aviation & Hotel',
                            RESEARCH: 'Research, Thesis & PhD',
                          } as Record<ShareCategory, string>
                        )[categoryFilter]
                      } share links found.`}
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredMyLinks.map((link) => (
                    <div
                      key={link.id}
                      className={`flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                        link.isActive
                          ? 'border-slate-200 bg-slate-50/60'
                          : 'border-amber-200 bg-amber-50/40 opacity-85'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <CategoryBadge category={link.category} />
                          <span className="text-sm font-semibold text-slate-900">
                            {link.title ||
                              (link.scope === 'ALL'
                                ? link.category === 'GOVT'
                                  ? 'All Govt Circulars'
                                  : link.category === 'UNIVERSITY'
                                    ? 'All University Circulars'
                                    : link.category === 'BANK'
                                      ? 'All Bank Circulars'
                                      : link.category === 'NGO'
                                        ? 'All NGO/INGO Circulars'
                                        : link.category === 'CORPORATE'
                                          ? 'All Corporate/MNC Circulars'
                                          : link.category === 'DEFENSE'
                                            ? 'All Defense & Forces Circulars'
                                            : link.category === 'HEALTHCARE'
                                              ? 'All Healthcare & Pharma Circulars'
                                            : link.category === 'RMG'
                                              ? 'All RMG & Textile Circulars'
                                            : link.category === 'AUTONOMOUS'
                                              ? 'All Autonomous & Utility Circulars'
                                            : link.category === 'MEDIA_AVIATION'
                                              ? 'All Media, Aviation & Hotel Circulars'
                                            : link.category === 'RESEARCH'
                                              ? 'All Research, Thesis & PhD Entries'
                                              : 'All Applications'
                                : link.category === 'GOVT'
                                  ? 'Selected Govt Circulars'
                                  : link.category === 'UNIVERSITY'
                                    ? 'Selected University Circulars'
                                    : link.category === 'BANK'
                                      ? 'Selected Bank Circulars'
                                      : link.category === 'NGO'
                                        ? 'Selected NGO/INGO Circulars'
                                        : link.category === 'CORPORATE'
                                          ? 'Selected Corporate/MNC Circulars'
                                          : link.category === 'DEFENSE'
                                            ? 'Selected Defense & Forces Circulars'
                                            : link.category === 'HEALTHCARE'
                                              ? 'Selected Healthcare & Pharma Circulars'
                                            : link.category === 'RMG'
                                              ? 'Selected RMG & Textile Circulars'
                                            : link.category === 'AUTONOMOUS'
                                              ? 'Selected Autonomous & Utility Circulars'
                                            : link.category === 'MEDIA_AVIATION'
                                              ? 'Selected Media, Aviation & Hotel Circulars'
                                            : link.category === 'RESEARCH'
                                              ? 'Selected Research, Thesis & PhD Entries'
                                              : 'Selected Applications')}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              link.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {link.isActive ? 'Active' : 'Cancelled / Paused'}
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
                            <Eye className="h-3 w-3 text-indigo-500" />
                            {link.visitCount ?? 0} visits
                          </span>
                        </div>
                        <p className="truncate font-mono text-[11px] text-slate-500">
                          {getShareUrl(link.token)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePermission(link)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {link.permission === 'EDIT' ? 'Set View-Only' : 'Allow Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(link)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                            link.isActive
                              ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {link.isActive ? (
                            <>
                              <PauseCircle className="h-3.5 w-3.5" /> Cancel Link
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-3.5 w-3.5" /> Reactivate
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(link.id, link.token)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          {copiedId === link.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label="Delete share link"
                          onClick={() => handleDeleteLink(link)}
                          className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Connected Viewers Cards (1 card per unique user) */}
            {groupedConnectedViewers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <Users className="mx-auto h-10 w-10 text-slate-400" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">No connected users yet</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Any signed-in user who opens your share link will appear here with their visit count.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {groupedConnectedViewers.map((group) => (
                  <div
                    key={group.viewer.id}
                    className="min-w-0 overflow-hidden flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs"
                  >
                    <div className="space-y-3 min-w-0">
                      <div className="flex items-start gap-3 min-w-0">
                        {group.viewer.avatarUrl ? (
                          <img
                            src={group.viewer.avatarUrl}
                            alt={group.viewer.name}
                            className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-indigo-100"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-base font-bold text-indigo-700">
                            {group.viewer.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-base font-bold text-slate-900">
                            {group.viewer.name}
                          </h3>
                          <p className="line-clamp-2 break-words text-xs text-slate-600">
                            {group.viewer.headline || 'JobTrack User'}
                          </p>
                          {group.viewer.locationName && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                              <MapPin className="h-3 w-3 shrink-0 text-indigo-500" />
                              <span className="truncate">{group.viewer.locationName}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-slate-100 pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Accessed Links ({group.items.length})
                        </p>
                        {group.items.map((item) => (
                          <Link
                            key={item.id}
                            href={`/shared/${item.shareLink.token}`}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <CategoryBadge category={item.shareLink.category} />
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  item.shareLink.permission === 'EDIT'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-200/70 text-slate-700'
                                }`}
                              >
                                {item.shareLink.permission === 'EDIT' ? 'Editor' : 'Viewer'}
                              </span>
                              <span className="truncate font-medium text-slate-800">
                                {item.shareLink.title ||
                                  (item.shareLink.scope === 'ALL'
                                    ? item.shareLink.category === 'GOVT'
                                      ? 'All Govt Circulars'
                                      : 'All Applications'
                                    : 'Selected')}
                              </span>
                            </div>
                            <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
                              <Eye className="h-3 w-3" />
                              {item.visitCount}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span>Last visit: {new Date(group.latestAccess).toLocaleDateString()}</span>
                      <span className="font-semibold text-indigo-600">
                        {group.totalVisits} {group.totalVisits === 1 ? 'visit' : 'visits'} total
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
