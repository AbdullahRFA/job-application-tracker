'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Briefcase, Landmark } from 'lucide-react';

export function ApplicationCategoryCards() {
  const pathname = usePathname();
  const isGovt = pathname === '/govt-jobs' || pathname.startsWith('/govt-jobs/');

  return (
    <div className="grid gap-3 sm:grid-cols-2" role="navigation" aria-label="Job tracker categories">
      <Link
        href="/applications"
        className={`group flex items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
          !isGovt
            ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              !isGovt
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100'
            }`}
          >
            <Briefcase className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Technical Jobs</h2>
              {!isGovt && (
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Software, engineering &amp; corporate applications
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            !isGovt ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'
          }`}
        />
      </Link>

      <Link
        href="/govt-jobs"
        className={`group flex items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
          isGovt
            ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isGovt
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100'
            }`}
          >
            <Landmark className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Govt Jobs</h2>
              {isGovt && (
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              BD government circulars, grades &amp; .gov.bd verification
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isGovt ? 'text-emerald-600' : 'text-slate-400 group-hover:text-emerald-600'
          }`}
        />
      </Link>
    </div>
  );
}
