'use client';

import Link from 'next/link';
import { ArrowRight, BarChart3, Briefcase, Clock, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Briefcase className="h-4 w-4" />
            </span>
            <span className="text-lg tracking-tight">JobTrack</span>
          </div>

          <div className="flex items-center gap-3">
            {!loading && user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
              Job Application Tracker Web Platform v1.0
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Replace spreadsheets with a secure, real-time job application command center.
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              Track every company tier, live deadline countdown, interview stage, HR contact, and
              next action in one place — backed by role-based access control and career analytics.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                {user ? 'Open Dashboard' : 'Create Free Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sign in to Workspace
              </Link>
            </div>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <Clock className="h-6 w-6 text-indigo-600" />
              <h2 className="mt-4 text-base font-semibold text-slate-900">Live Deadline Countdowns</h2>
              <p className="mt-2 text-sm text-slate-600">
                Automatic 48-hour urgent reminders, 7-day upcoming deadline feed, and overdue flags
                so you never miss an application window.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <BarChart3 className="h-6 w-6 text-indigo-600" />
              <h2 className="mt-4 text-base font-semibold text-slate-900">Real-Time Pipeline Metrics</h2>
              <p className="mt-2 text-sm text-slate-600">
                Instant dashboard counters, status breakdown charts, monthly trends, and one-click
                CSV import/export.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <ShieldCheck className="h-6 w-6 text-indigo-600" />
              <h2 className="mt-4 text-base font-semibold text-slate-900">OWASP &amp; RBAC Security</h2>
              <p className="mt-2 text-sm text-slate-600">
                Server-enforced User, Admin, and Super Admin permissions, private feedback isolation,
                account lockout protection, and full GDPR data export.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
