'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  Briefcase,
  Building,
  Building2,
  Factory,
  FlaskConical,
  Globe,
  GraduationCap,
  Landmark,
  Plane,
  Shield,
  Stethoscope,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isTrackerEnabled } from '@/lib/trackers';
import { ShareCategory } from '@/types';

interface CardDef {
  key: ShareCategory;
  href: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  activeCard: string;
  inactiveHover: string;
  activeIcon: string;
  inactiveIcon: string;
  activeBadge: string;
  activeArrow: string;
}

const CARDS: CardDef[] = [
  {
    key: 'TECH',
    href: '/applications',
    title: 'Technical Jobs',
    subtitle: 'Software, IT & Tier 1/2/3 Roles',
    icon: Briefcase,
    activeCard: 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 shadow-xs',
    inactiveHover: 'hover:border-indigo-300',
    activeIcon: 'bg-indigo-600 text-white',
    inactiveIcon: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100',
    activeBadge: 'bg-indigo-600',
    activeArrow: 'text-indigo-600',
  },
  {
    key: 'GOVT',
    href: '/govt-jobs',
    title: 'Govt Jobs (BD)',
    subtitle: 'BCS, Ministries, PSC & Teletalk',
    icon: Landmark,
    activeCard: 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30 shadow-xs',
    inactiveHover: 'hover:border-emerald-300',
    activeIcon: 'bg-emerald-600 text-white',
    inactiveIcon: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100',
    activeBadge: 'bg-emerald-600',
    activeArrow: 'text-emerald-600',
  },
  {
    key: 'UNIVERSITY',
    href: '/university-jobs',
    title: 'University Jobs (BD)',
    subtitle: 'Public & Private University Circulars',
    icon: GraduationCap,
    activeCard: 'border-violet-500 bg-violet-50/70 ring-1 ring-violet-500/30 shadow-xs',
    inactiveHover: 'hover:border-violet-300',
    activeIcon: 'bg-violet-600 text-white',
    inactiveIcon: 'bg-violet-50 text-violet-700 group-hover:bg-violet-100',
    activeBadge: 'bg-violet-600',
    activeArrow: 'text-violet-600',
  },
  {
    key: 'BANK',
    href: '/bank-jobs',
    title: 'Bank Jobs (BD)',
    subtitle: 'Govt BSC, Private & Islamic Banks',
    icon: Building,
    activeCard: 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500/30 shadow-xs',
    inactiveHover: 'hover:border-amber-300',
    activeIcon: 'bg-amber-600 text-white',
    inactiveIcon: 'bg-amber-50 text-amber-700 group-hover:bg-amber-100',
    activeBadge: 'bg-amber-600',
    activeArrow: 'text-amber-600',
  },
  {
    key: 'NGO',
    href: '/ngo-jobs',
    title: 'NGO / INGO / UN',
    subtitle: 'BRAC, UN Agencies & Donor Projects',
    icon: Globe,
    activeCard: 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30 shadow-xs',
    inactiveHover: 'hover:border-teal-300',
    activeIcon: 'bg-teal-600 text-white',
    inactiveIcon: 'bg-teal-50 text-teal-700 group-hover:bg-teal-100',
    activeBadge: 'bg-teal-600',
    activeArrow: 'text-teal-600',
  },
  {
    key: 'CORPORATE',
    href: '/corporate-jobs',
    title: 'Corporate / MNC',
    subtitle: 'FMCG, MT Programs & Conglomerates',
    icon: Building2,
    activeCard: 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500/30 shadow-xs',
    inactiveHover: 'hover:border-sky-300',
    activeIcon: 'bg-sky-600 text-white',
    inactiveIcon: 'bg-sky-50 text-sky-700 group-hover:bg-sky-100',
    activeBadge: 'bg-sky-600',
    activeArrow: 'text-sky-600',
  },
  {
    key: 'DEFENSE',
    href: '/defense-jobs',
    title: 'Defense & Forces',
    subtitle: 'Army, Navy, Air Force, ISSB & Police',
    icon: Shield,
    activeCard: 'border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700/30 shadow-xs',
    inactiveHover: 'hover:border-emerald-500',
    activeIcon: 'bg-emerald-800 text-white',
    inactiveIcon: 'bg-emerald-50 text-emerald-800 group-hover:bg-emerald-100',
    activeBadge: 'bg-emerald-800',
    activeArrow: 'text-emerald-700',
  },
  {
    key: 'HEALTHCARE',
    href: '/healthcare-jobs',
    title: 'Healthcare & Pharma',
    subtitle: 'Hospitals, Pharma Plant, PMD & MPO',
    icon: Stethoscope,
    activeCard: 'border-pink-500 bg-pink-50/70 ring-1 ring-pink-500/30 shadow-xs',
    inactiveHover: 'hover:border-pink-300',
    activeIcon: 'bg-pink-600 text-white',
    inactiveIcon: 'bg-pink-50 text-pink-700 group-hover:bg-pink-100',
    activeBadge: 'bg-pink-600',
    activeArrow: 'text-pink-600',
  },
  {
    key: 'MEDIA_AVIATION',
    href: '/media-aviation-jobs',
    title: 'Media, Aviation & Hotel',
    subtitle: 'Airlines/CAAB, TV/Print & 5-Star Hotels',
    icon: Plane,
    activeCard: 'border-fuchsia-500 bg-fuchsia-50/70 ring-1 ring-fuchsia-500/30 shadow-xs',
    inactiveHover: 'hover:border-fuchsia-300',
    activeIcon: 'bg-fuchsia-600 text-white',
    inactiveIcon: 'bg-fuchsia-50 text-fuchsia-700 group-hover:bg-fuchsia-100',
    activeBadge: 'bg-fuchsia-600',
    activeArrow: 'text-fuchsia-600',
  },
  {
    key: 'AUTONOMOUS',
    href: '/autonomous-jobs',
    title: 'Autonomous & Utility',
    subtitle: 'DESCO, PGCB, Petrobangla, BTRC & BEZA',
    icon: Zap,
    activeCard: 'border-cyan-500 bg-cyan-50/70 ring-1 ring-cyan-500/30 shadow-xs',
    inactiveHover: 'hover:border-cyan-300',
    activeIcon: 'bg-cyan-600 text-white',
    inactiveIcon: 'bg-cyan-50 text-cyan-700 group-hover:bg-cyan-100',
    activeBadge: 'bg-cyan-600',
    activeArrow: 'text-cyan-600',
  },
  {
    key: 'RMG',
    href: '/rmg-jobs',
    title: 'RMG & Textile',
    subtitle: 'Composite Factories, Buying Houses & Mills',
    icon: Factory,
    activeCard: 'border-orange-500 bg-orange-50/70 ring-1 ring-orange-500/30 shadow-xs',
    inactiveHover: 'hover:border-orange-300',
    activeIcon: 'bg-orange-600 text-white',
    inactiveIcon: 'bg-orange-50 text-orange-700 group-hover:bg-orange-100',
    activeBadge: 'bg-orange-600',
    activeArrow: 'text-orange-600',
  },
  {
    key: 'RESEARCH',
    href: '/research-projects',
    title: 'Research, Thesis & PhD',
    subtitle: 'PhD, UG/MS Thesis, RA/Fellowship & Labs',
    icon: FlaskConical,
    activeCard: 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 shadow-xs',
    inactiveHover: 'hover:border-indigo-300',
    activeIcon: 'bg-indigo-600 text-white',
    inactiveIcon: 'bg-indigo-50 text-indigo-700 group-hover:bg-indigo-100',
    activeBadge: 'bg-indigo-600',
    activeArrow: 'text-indigo-600',
  },
];

export function ApplicationCategoryCards() {
  const pathname = usePathname();
  const { user } = useAuth();

  const visibleCards = CARDS.filter((c) => isTrackerEnabled(user, c.key));
  if (visibleCards.length <= 1) {
    return null;
  }

  return (
    <div
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      role="navigation"
      aria-label="Job tracker categories"
    >
      {visibleCards.map((card) => {
        const isActive = pathname === card.href || pathname.startsWith(`${card.href}/`);
        const Icon = card.icon;

        return (
          <Link
            key={card.key}
            href={card.href}
            className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all ${
              isActive
                ? card.activeCard
                : `border-slate-200 bg-white ${card.inactiveHover} hover:bg-slate-50/70 shadow-xs`
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  isActive ? card.activeIcon : card.inactiveIcon
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">{card.title}</h2>
                  {isActive && (
                    <span
                      className={`rounded-full ${card.activeBadge} px-2 py-0.5 text-[10px] font-semibold text-white`}
                    >
                      Active
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-600">{card.subtitle}</p>
              </div>
            </div>
            <ArrowRight
              className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                isActive ? card.activeArrow : 'text-slate-400 group-hover:text-slate-700'
              }`}
            />
          </Link>
        );
      })}
    </div>
  );
}
