import { ShareCategory, User } from '@/types';

export interface TrackerOption {
  key: ShareCategory;
  label: string;
  shortLabel: string;
  description: string;
  href: string;
}

export const TRACKER_OPTIONS: TrackerOption[] = [
  {
    key: 'TECH',
    label: 'Technical & Corporate Tech',
    shortLabel: 'Technical Jobs',
    description: 'Software, IT, Tier-1/2/3 tech companies & global applications',
    href: '/applications',
  },
  {
    key: 'GOVT',
    label: 'Govt Jobs (BD)',
    shortLabel: 'Govt Jobs',
    description: 'BCS, Ministries, PSC, Teletalk & gazetted circulars',
    href: '/govt-jobs',
  },
  {
    key: 'UNIVERSITY',
    label: 'University Jobs (BD)',
    shortLabel: 'University Jobs',
    description: 'Public & private university faculty/officer circulars',
    href: '/university-jobs',
  },
  {
    key: 'BANK',
    label: 'Bank Jobs (BD)',
    shortLabel: 'Bank Jobs',
    description: 'Bangladesh Bank BSC, state & private commercial banks',
    href: '/bank-jobs',
  },
  {
    key: 'NGO',
    label: 'NGO / INGO / UN',
    shortLabel: 'NGO / INGO',
    description: 'BRAC, UN agencies, donor projects & development sector',
    href: '/ngo-jobs',
  },
  {
    key: 'CORPORATE',
    label: 'Corporate / FMCG / MNC',
    shortLabel: 'Corporate / MNC',
    description: 'MT programs, Unilever/BAT/Nestlé & local conglomerates',
    href: '/corporate-jobs',
  },
  {
    key: 'DEFENSE',
    label: 'Defense & Law Enforcement',
    shortLabel: 'Defense & Forces',
    description: 'Army, Navy, Air Force, ISSB, BGB & Bangladesh Police',
    href: '/defense-jobs',
  },
  {
    key: 'HEALTHCARE',
    label: 'Healthcare & Pharma',
    shortLabel: 'Healthcare & Pharma',
    description: 'Hospitals, BMDC/PCB/BNMC roles, Pharma Plant, PMD & MPO',
    href: '/healthcare-jobs',
  },
  {
    key: 'RMG',
    label: 'RMG & Textile',
    shortLabel: 'RMG & Textile',
    description: 'Composite factories, buying houses & textile mills',
    href: '/rmg-jobs',
  },
  {
    key: 'AUTONOMOUS',
    label: 'Autonomous & Utility',
    shortLabel: 'Autonomous & Utility',
    description: 'DESCO, PGCB, Petrobangla, WASA, BTRC & BEZA',
    href: '/autonomous-jobs',
  },
  {
    key: 'MEDIA_AVIATION',
    label: 'Media, Aviation & Hotel',
    shortLabel: 'Media, Aviation & Hotel',
    description: 'Airlines/CAAB, TV/Print media & 5-star hospitality',
    href: '/media-aviation-jobs',
  },
  {
    key: 'RESEARCH',
    label: 'Research, Thesis & PhD',
    shortLabel: 'Research, Thesis & PhD',
    description: 'PhD programs, UG/MS theses, RA/fellowships & supervisor outreach',
    href: '/research-projects',
  },
];

export const ALL_TRACKER_KEYS: ShareCategory[] = TRACKER_OPTIONS.map((t) => t.key);

export function getEnabledTrackers(user: User | null | undefined): ShareCategory[] {
  if (!user?.enabledTrackers || user.enabledTrackers.length === 0) {
    return ALL_TRACKER_KEYS;
  }
  return user.enabledTrackers;
}

export function isTrackerEnabled(user: User | null | undefined, key: ShareCategory): boolean {
  return getEnabledTrackers(user).includes(key);
}

export function getDefaultTrackerHref(user: User | null | undefined): string {
  const enabled = getEnabledTrackers(user);
  const first = TRACKER_OPTIONS.find((t) => enabled.includes(t.key));
  return first?.href ?? '/applications';
}
