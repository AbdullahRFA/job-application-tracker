'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Eye, MapPin, Pencil, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { api, getApiErrorMessage } from '@/lib/api';
import { ConnectedViewerItem, ShareConnectionItem, ShareLinkItem } from '@/types';

export default function SharedWithMePage() {
  const [tab, setTab] = useState<'with-me' | 'connected'>('with-me');
  const [connections, setConnections] = useState<ShareConnectionItem[]>([]);
  const [connectedViewers, setConnectedViewers] = useState<ConnectedViewerItem[]>([]);
  const [myLinks, setMyLinks] = useState<ShareLinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get('/shares/with-me'),
      api.get('/shares/connections'),
      api.get('/shares'),
    ])
      .then(([withMeRes, viewersRes, linksRes]) => {
        setConnections(withMeRes.data.data.items);
        setConnectedViewers(viewersRes.data.data.items);
        setMyLinks(linksRes.data.data.items);
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load shared connections')))
      .finally(() => setLoading(false));
  }, []);

  const totalLinkVisits = myLinks.reduce((sum, l) => sum + (l.visitCount ?? 0), 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Shared &amp; Connected</h1>
            <p className="text-sm text-slate-600">
              View applications shared with you and see everyone who connected through your share links.
            </p>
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
              Shared With Me ({connections.length})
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
              Connected Users ({connectedViewers.length})
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : tab === 'with-me' ? (
          connections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Users className="mx-auto h-10 w-10 text-slate-400" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">No shared profiles yet</h2>
              <p className="mt-1 text-sm text-slate-500">
                When someone shares their JobTrack link with you and you open it while signed in,
                they will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {connections.map((conn) => (
                <Link
                  key={conn.id}
                  href={`/shared/${conn.shareLink.token}`}
                  className="group min-w-0 overflow-hidden flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                >
                  <div className="space-y-3 min-w-0">
                    <div className="flex items-start gap-3 min-w-0">
                      {conn.owner.avatarUrl ? (
                        <img
                          src={conn.owner.avatarUrl}
                          alt={conn.owner.name}
                          className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-indigo-100"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-base font-bold text-indigo-700">
                          {conn.owner.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-bold text-slate-900 group-hover:text-indigo-600">
                          {conn.owner.name}
                        </h2>
                        <p className="line-clamp-2 break-words text-xs text-slate-600">
                          {conn.owner.headline || 'Job Seeker on JobTrack'}
                        </p>
                        {conn.owner.locationName && (
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                            <MapPin className="h-3 w-3 shrink-0 text-indigo-500" />
                            <span className="truncate">{conn.owner.locationName}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          conn.shareLink.permission === 'EDIT'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        {conn.shareLink.permission === 'EDIT' ? (
                          <>
                            <Pencil className="h-3 w-3" /> Editor
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" /> Viewer
                          </>
                        )}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                        {conn.shareLink.title ||
                          (conn.shareLink.scope === 'ALL'
                            ? 'All Applications'
                            : `${conn.shareLink._count?.applications ?? 0} Selected`)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>Last viewed {new Date(conn.lastAccessedAt).toLocaleDateString()}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-5">
            {/* Share Link Visits Summary */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Active Share Links</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{myLinks.length}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Connected Users</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{connectedViewers.length}</p>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Total Page Visits</p>
                <p className="mt-1 text-2xl font-bold text-indigo-600">{totalLinkVisits}</p>
              </div>
            </div>

            {connectedViewers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <Users className="mx-auto h-10 w-10 text-slate-400" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">No connected users yet</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Share your applications link from the Applications page. Any signed-in user who opens
                  your link will appear here with their visit count.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {connectedViewers.map((item) => (
                  <div
                    key={item.id}
                    className="min-w-0 overflow-hidden flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs"
                  >
                    <div className="space-y-3 min-w-0">
                      <div className="flex items-start gap-3 min-w-0">
                        {item.viewer.avatarUrl ? (
                          <img
                            src={item.viewer.avatarUrl}
                            alt={item.viewer.name}
                            className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-indigo-100"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-base font-bold text-indigo-700">
                            {item.viewer.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-base font-bold text-slate-900">
                            {item.viewer.name}
                          </h3>
                          <p className="line-clamp-2 break-words text-xs text-slate-600">
                            {item.viewer.headline || 'JobTrack User'}
                          </p>
                          {item.viewer.locationName && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                              <MapPin className="h-3 w-3 shrink-0 text-indigo-500" />
                              <span className="truncate">{item.viewer.locationName}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          <Eye className="h-3 w-3" />
                          {item.visitCount} {item.visitCount === 1 ? 'visit' : 'visits'}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.shareLink.permission === 'EDIT'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {item.shareLink.permission === 'EDIT' ? 'Editor' : 'Viewer'}
                        </span>
                        <span className="truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                          {item.shareLink.title ||
                            (item.shareLink.scope === 'ALL' ? 'All Applications' : 'Selected')}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span>Last visit: {new Date(item.lastAccessedAt).toLocaleDateString()}</span>
                      <Link
                        href={`/shared/${item.shareLink.token}`}
                        className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                      >
                        View Link ({item.shareLink.visitCount} total)
                      </Link>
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
