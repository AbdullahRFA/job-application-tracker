'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Briefcase,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getDefaultTrackerHref } from '@/lib/trackers';
import { RoleName } from '@/types';

interface AppShellProps {
  children: React.ReactNode;
  allowedRoles?: RoleName[];
}

export function AppShell({ children, allowedRoles }: AppShellProps) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-600">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <span className="text-sm font-medium">Loading workspace...</span>
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <ShieldCheck className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">Access Denied (403)</h1>
          <p className="mt-1 text-sm text-slate-600">
            You do not have permission to view this page.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN';

  const applicationsHref = getDefaultTrackerHref(user);

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
    { href: '/job-search', label: 'Job Search', shortLabel: 'Search', icon: Search },
    { href: applicationsHref, label: 'Applications', shortLabel: 'Jobs', icon: Briefcase },
    { href: '/shared-with-me', label: 'Shared With Me', shortLabel: 'Shared', icon: Users },
    { href: '/profile', label: 'Profile & Privacy', shortLabel: 'Profile', icon: UserCircle },
    ...(isAdmin ? [{ href: '/admin', label: 'Admin Console', shortLabel: 'Admin', icon: ShieldCheck }] : []),
  ];

  const isNavActive = (href: string) =>
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    (href === applicationsHref &&
      (pathname === '/applications' ||
        pathname.startsWith('/applications/') ||
        pathname === '/govt-jobs' ||
        pathname.startsWith('/govt-jobs/') ||
        pathname === '/university-jobs' ||
        pathname.startsWith('/university-jobs/') ||
        pathname === '/bank-jobs' ||
        pathname.startsWith('/bank-jobs/') ||
        pathname === '/ngo-jobs' ||
        pathname.startsWith('/ngo-jobs/') ||
        pathname === '/corporate-jobs' ||
        pathname.startsWith('/corporate-jobs/') ||
        pathname === '/defense-jobs' ||
        pathname.startsWith('/defense-jobs/') ||
        pathname === '/healthcare-jobs' ||
        pathname.startsWith('/healthcare-jobs/') ||
        pathname === '/rmg-jobs' ||
        pathname.startsWith('/rmg-jobs/') ||
        pathname === '/autonomous-jobs' ||
        pathname.startsWith('/autonomous-jobs/') ||
        pathname === '/media-aviation-jobs' ||
        pathname.startsWith('/media-aviation-jobs/') ||
        pathname === '/research-projects' ||
        pathname.startsWith('/research-projects/')));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2 font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Briefcase className="h-4 w-4" />
              </span>
              <span className="text-base tracking-tight">JobTrack</span>
            </Link>

            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5 text-right">
              <div>
                <p className="text-sm font-medium text-slate-900 leading-none">{user.name}</p>
                <p className="mt-1 text-xs text-slate-500">{user.role.replace('_', ' ')}</p>
              </div>
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover ring-1 ring-slate-200"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav aria-label="Mobile navigation" className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                      active
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => logout()}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="animate-fade-in mx-auto w-full max-w-7xl flex-1 px-3.5 pt-5 pb-24 sm:px-6 md:py-6 lg:px-8">
        {children}
      </main>

      {/* Mobile App-Mode Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-flow-col auto-cols-fr">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
                  active ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
