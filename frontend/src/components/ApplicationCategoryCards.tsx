'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Briefcase, Building, Building2, Factory, FlaskConical, Globe, GraduationCap, Landmark, Plane, Shield, Stethoscope, Zap } from 'lucide-react';

export function ApplicationCategoryCards() {
  const pathname = usePathname();
  const isGovt = pathname === '/govt-jobs' || pathname.startsWith('/govt-jobs/');
  const isUniv = pathname === '/university-jobs' || pathname.startsWith('/university-jobs/');
  const isBank = pathname === '/bank-jobs' || pathname.startsWith('/bank-jobs/');
  const isNgo = pathname === '/ngo-jobs' || pathname.startsWith('/ngo-jobs/');
  const isCorp = pathname === '/corporate-jobs' || pathname.startsWith('/corporate-jobs/');
  const isDef = pathname === '/defense-jobs' || pathname.startsWith('/defense-jobs/');
  const isHealthcare = pathname === '/healthcare-jobs' || pathname.startsWith('/healthcare-jobs/');
  const isRmg = pathname === '/rmg-jobs' || pathname.startsWith('/rmg-jobs/');
  const isAuto = pathname === '/autonomous-jobs' || pathname.startsWith('/autonomous-jobs/');
  const isMediaAviation =
    pathname === '/media-aviation-jobs' || pathname.startsWith('/media-aviation-jobs/');
  const isResearch =
    pathname === '/research-projects' || pathname.startsWith('/research-projects/');
  const isTech = !isGovt && !isUniv && !isBank && !isNgo && !isCorp && !isDef && !isHealthcare && !isRmg && !isAuto && !isMediaAviation && !isResearch;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" role="navigation" aria-label="Job tracker categories">
      <Link
        href="/applications"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isTech
            ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isTech
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100'
            }`}
          >
            <Briefcase className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Technical Jobs</h2>
              {isTech && (
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Software, engineering &amp; corporate roles
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isTech ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'
          }`}
        />
      </Link>

      <Link
        href="/govt-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isGovt
            ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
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
              BD government circulars &amp; .gov.bd checks
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isGovt ? 'text-emerald-600' : 'text-slate-400 group-hover:text-emerald-600'
          }`}
        />
      </Link>

      <Link
        href="/university-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isUniv
            ? 'border-violet-500 bg-violet-50/70 ring-1 ring-violet-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isUniv
                ? 'bg-violet-600 text-white'
                : 'bg-violet-50 text-violet-700 group-hover:bg-violet-100'
            }`}
          >
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">University Jobs</h2>
              {isUniv && (
                <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Public &amp; private university faculty/admin
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isUniv ? 'text-violet-600' : 'text-slate-400 group-hover:text-violet-600'
          }`}
        />
      </Link>

      <Link
        href="/bank-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isBank
            ? 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isBank
                ? 'bg-amber-600 text-white'
                : 'bg-amber-50 text-amber-700 group-hover:bg-amber-100'
            }`}
          >
            <Building className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Bank Jobs</h2>
              {isBank && (
                <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Govt (BSC), Private, Islamic &amp; Foreign banks
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isBank ? 'text-amber-600' : 'text-slate-400 group-hover:text-amber-600'
          }`}
        />
      </Link>

      <Link
        href="/ngo-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isNgo
            ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isNgo
                ? 'bg-teal-600 text-white'
                : 'bg-teal-50 text-teal-700 group-hover:bg-teal-100'
            }`}
          >
            <Globe className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">NGO / INGO</h2>
              {isNgo && (
                <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              NGO, INGO, UN &amp; Development sector
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isNgo ? 'text-teal-600' : 'text-slate-400 group-hover:text-teal-600'
          }`}
        />
      </Link>

      <Link
        href="/corporate-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isCorp
            ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isCorp
                ? 'bg-sky-600 text-white'
                : 'bg-sky-50 text-sky-700 group-hover:bg-sky-100'
            }`}
          >
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Corporate &amp; MNC</h2>
              {isCorp && (
                <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Private Corporate, FMCG &amp; MNC roles
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isCorp ? 'text-sky-600' : 'text-slate-400 group-hover:text-sky-600'
          }`}
        />
      </Link>

      <Link
        href="/defense-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isDef
            ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-rose-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isDef
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700 group-hover:bg-rose-100'
            }`}
          >
            <Shield className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Defense &amp; Forces</h2>
              {isDef && (
                <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Army, Navy, Air Force, BGB &amp; Police
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isDef ? 'text-rose-600' : 'text-slate-400 group-hover:text-rose-600'
          }`}
        />
      </Link>

      <Link
        href="/healthcare-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isHealthcare
            ? 'border-pink-500 bg-pink-50/70 ring-1 ring-pink-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-pink-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isHealthcare
                ? 'bg-pink-600 text-white'
                : 'bg-pink-50 text-pink-700 group-hover:bg-pink-100'
            }`}
          >
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Healthcare &amp; Pharma</h2>
              {isHealthcare && (
                <span className="rounded-full bg-pink-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Hospitals, Pharma Plant, PMD &amp; MPO
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isHealthcare ? 'text-pink-600' : 'text-slate-400 group-hover:text-pink-600'
          }`}
        />
      </Link>

      <Link
        href="/media-aviation-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isMediaAviation
            ? 'border-fuchsia-500 bg-fuchsia-50/70 ring-1 ring-fuchsia-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-fuchsia-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isMediaAviation
                ? 'bg-fuchsia-600 text-white'
                : 'bg-fuchsia-50 text-fuchsia-700 group-hover:bg-fuchsia-100'
            }`}
          >
            <Plane className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Media, Aviation &amp; Hotel</h2>
              {isMediaAviation && (
                <span className="rounded-full bg-fuchsia-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Airlines/CAAB, TV/Print &amp; 5-Star Hotels
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isMediaAviation ? 'text-fuchsia-600' : 'text-slate-400 group-hover:text-fuchsia-600'
          }`}
        />
      </Link>

      <Link
        href="/autonomous-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isAuto
            ? 'border-cyan-500 bg-cyan-50/70 ring-1 ring-cyan-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-cyan-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isAuto
                ? 'bg-cyan-600 text-white'
                : 'bg-cyan-50 text-cyan-700 group-hover:bg-cyan-100'
            }`}
          >
            <Zap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Autonomous &amp; Utility</h2>
              {isAuto && (
                <span className="rounded-full bg-cyan-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              DESCO, PGCB, Petrobangla, BTRC &amp; BEZA
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isAuto ? 'text-cyan-600' : 'text-slate-400 group-hover:text-cyan-600'
          }`}
        />
      </Link>

      <Link
        href="/rmg-jobs"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isRmg
            ? 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-orange-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isRmg
                ? 'bg-orange-600 text-white'
                : 'bg-orange-50 text-orange-700 group-hover:bg-orange-100'
            }`}
          >
            <Factory className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">RMG &amp; Textile</h2>
              {isRmg && (
                <span className="rounded-full bg-orange-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              Composite Factories, Buying Houses &amp; Mills
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isRmg ? 'text-orange-600' : 'text-slate-400 group-hover:text-orange-600'
          }`}
        />
      </Link>

      <Link
        href="/research-projects"
        className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
          isResearch
            ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 shadow-xs'
            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/70 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isResearch
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-50 text-indigo-700 group-hover:bg-indigo-100'
            }`}
          >
            <FlaskConical className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Research, Thesis &amp; PhD</h2>
              {isResearch && (
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Active
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-600">
              PhD, UG/MS Thesis, RA/Fellowship &amp; Labs
            </p>
          </div>
        </div>
        <ArrowRight
          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            isResearch ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'
          }`}
        />
      </Link>
    </div>
  );
}
