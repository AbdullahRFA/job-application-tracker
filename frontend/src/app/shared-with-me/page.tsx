'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Eye, MapPin, Pencil, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { api, getApiErrorMessage } from '@/lib/api';
import { ShareConnectionItem } from '@/types';

export default function SharedWithMePage() {
  const [connections, setConnections] = useState<ShareConnectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/shares/with-me')
      .then((res) => setConnections(res.data.data.items))
      .catch((err) => setError(getApiErrorMessage(err, 'Failed to load shared profiles')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Shared With Me</h1>
          <p className="text-sm text-slate-600">
            Users who shared their job applications with you. Click any card to open their shared page.
          </p>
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
        ) : connections.length === 0 ? (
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
        )}
      </div>
    </AppShell>
  );
}
