'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Link2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Trash2,
  Unlock,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/components/AppShell';
import { TrackerPreferencesSelector } from '@/components/TrackerPreferencesSelector';
import { useAuth } from '@/context/AuthContext';
import { api, getApiErrorMessage } from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import { ALL_TRACKER_KEYS, TRACKER_OPTIONS } from '@/lib/trackers';
import { ActivityLog, AuditLog, RoleName, ShareCategory, SystemSettings, UserStatus } from '@/types';

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  status: UserStatus;
  isEmailVerified: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  enabledTrackers?: ShareCategory[];
  totalRecords?: number;
  _count: { applications: number; shareLinks?: number };
}

interface AdminOverviewData {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    verifiedUsers: number;
    unverifiedUsers: number;
    newRegistrationsLast7Days: number;
    totalApplications: number;
    totalAllRecords: number;
    totalShareLinks: number;
    activeShareLinks: number;
    totalShareConnections: number;
    totalWebsiteVisits: number;
    uniqueWebsiteVisitors: number;
    visitsLast7Days: number;
    loggedInUsersCount: number;
  };
  trackerBreakdown: { category: ShareCategory; label: string; count: number }[];
  userPurposeStats: { category: ShareCategory; label: string; usersEnabled: number }[];
  loginTrends: { date: string; logins: number; failedLogins: number }[];
  featureUsage: { actionType: string; count: number }[];
}

type VisitorRangeKey =
  | 'all_time'
  | 'current_month'
  | 'last_month'
  | 'last_6_months'
  | 'last_1_year'
  | 'custom';

interface VisitorAnalyticsData {
  range: VisitorRangeKey;
  startDate: string | null;
  endDate: string | null;
  totalVisits: number;
  uniqueVisitors: number;
  signedInVisits: number;
  anonymousVisits: number;
  timeline: { period: string; visits: number; uniqueVisitors: number }[];
}

interface AdminShareRow {
  id: string;
  token: string;
  title: string | null;
  category: ShareCategory;
  scope: string;
  permission: string;
  isActive: boolean;
  visitCount: number;
  createdAt: string;
  owner: { id: string; name: string; email: string };
  _count: { connections: number };
}

interface AdminRecordRow {
  id: string;
  category: ShareCategory;
  title: string;
  organization: string;
  status: string;
  closingDate: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
}

interface AdminUserProfile {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  status: UserStatus;
  isEmailVerified: boolean;
  avatarUrl: string | null;
  headline: string | null;
  bio: string | null;
  phone: string | null;
  skills: string[];
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  experienceSummary: string | null;
  locationName: string | null;
  enabledTrackers: ShareCategory[];
  emailRemindersOptIn: boolean;
  reminderLeadMinutes: number;
  aiOptIn: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  _count: Record<string, number>;
}

interface AlertsData {
  lockedOrAtRiskUsers: {
    id: string;
    name: string;
    email: string;
    failedLoginAttempts: number;
    lockedUntil: string | null;
  }[];
  recentSecurityEvents: (ActivityLog & {
    user: { id: string; name: string; email: string };
  })[];
}

type TabKey = 'overview' | 'users' | 'shares' | 'records' | 'audit' | 'alerts' | 'settings';

export default function AdminConsolePage() {
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const [tab, setTab] = useState<TabKey>('overview');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const initialUsersCache = getCached<{ items: AdminUserRow[]; totalPages: number }>('admin_users_default');
  const [overview, setOverview] = useState<AdminOverviewData | null>(
    () => getCached<AdminOverviewData>('admin_overview')
  );
  const [visitorRange, setVisitorRange] = useState<VisitorRangeKey>('all_time');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [visitorStats, setVisitorStats] = useState<VisitorAnalyticsData | null>(
    () => getCached<VisitorAnalyticsData>('admin_visitors_all_time')
  );
  const [visitorLoading, setVisitorLoading] = useState(false);
  const [users, setUsers] = useState<AdminUserRow[]>(
    () => initialUsersCache?.items ?? []
  );
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(
    () => initialUsersCache?.totalPages ?? 1
  );

  const [activityModalUser, setActivityModalUser] = useState<AdminUserRow | null>(null);
  const [userActivities, setUserActivities] = useState<ActivityLog[]>([]);
  const [trackersModalUser, setTrackersModalUser] = useState<AdminUserRow | null>(null);
  const [editingTrackers, setEditingTrackers] = useState<ShareCategory[]>([...ALL_TRACKER_KEYS]);
  const [profileModalUser, setProfileModalUser] = useState<AdminUserProfile | null>(null);

  const [shares, setShares] = useState<AdminShareRow[]>(
    () => getCached<AdminShareRow[]>('admin_shares_default') ?? []
  );
  const [shareSearch, setShareSearch] = useState('');
  const [shareCategoryFilter, setShareCategoryFilter] = useState('');

  const [records, setRecords] = useState<AdminRecordRow[]>(
    () => getCached<AdminRecordRow[]>('admin_records_TECH') ?? []
  );
  const [recordCategory, setRecordCategory] = useState<ShareCategory>('TECH');
  const [recordSearch, setRecordSearch] = useState('');

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(
    () => getCached<AuditLog[]>('admin_audit') ?? []
  );
  const [alerts, setAlerts] = useState<AlertsData | null>(
    () => getCached<AlertsData>('admin_alerts')
  );
  const [settings, setSettings] = useState<SystemSettings | null>(
    () => getCached<SystemSettings>('admin_settings')
  );

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.get('/admin/overview');
      setOverview(res.data.data);
      setCached('admin_overview', res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin overview'));
    }
  }, []);

  const loadVisitorStats = useCallback(
    async (range: VisitorRangeKey, start?: string, end?: string) => {
      if (range === 'custom' && (!start || !end)) return;
      const cacheKey = `admin_visitors_${range}`;
      if (range !== 'custom') {
        const cached = getCached<VisitorAnalyticsData>(cacheKey);
        if (cached) setVisitorStats(cached);
      }
      setVisitorLoading(true);
      try {
        const params: Record<string, string> = { range };
        if (range === 'custom' && start && end) {
          params.startDate = start;
          params.endDate = end;
        }
        const res = await api.get('/admin/visitors', { params });
        setVisitorStats(res.data.data);
        if (range !== 'custom') {
          setCached(cacheKey, res.data.data);
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load visitor analytics'));
      } finally {
        setVisitorLoading(false);
      }
    },
    []
  );

  const loadUsers = useCallback(async () => {
    const isDefault = userPage === 1 && !userSearch.trim() && !userRoleFilter && !userStatusFilter;
    try {
      const params: Record<string, string | number> = { page: userPage, limit: 15 };
      if (userSearch.trim()) params.search = userSearch.trim();
      if (userRoleFilter) params.role = userRoleFilter;
      if (userStatusFilter) params.status = userStatusFilter;
      const res = await api.get('/admin/users', { params });
      const items = res.data.data.items;
      const totalPages = res.data.data.pagination.totalPages;
      setUsers(items);
      setUserTotalPages(totalPages);
      if (isDefault) {
        setCached('admin_users_default', { items, totalPages });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load users'));
    }
  }, [userPage, userSearch, userRoleFilter, userStatusFilter]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const res = await api.get('/admin/audit-logs', { params: { limit: 50 } });
      setAuditLogs(res.data.data.items);
      setCached('admin_audit', res.data.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load audit logs'));
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    try {
      const res = await api.get('/admin/alerts');
      setAlerts(res.data.data);
      setCached('admin_alerts', res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load security alerts'));
    }
  }, []);

  const loadSettings = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      const res = await api.get('/admin/settings');
      setSettings(res.data.data.settings);
      setCached('admin_settings', res.data.data.settings);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load system settings'));
    }
  }, [isSuperAdmin]);

  const loadShares = useCallback(async () => {
    const isDefault = !shareSearch.trim() && !shareCategoryFilter;
    try {
      const params: Record<string, string | number> = { limit: 50 };
      if (shareSearch.trim()) params.search = shareSearch.trim();
      if (shareCategoryFilter) params.category = shareCategoryFilter;
      const res = await api.get('/admin/shares', { params });
      setShares(res.data.data.items);
      if (isDefault) {
        setCached('admin_shares_default', res.data.data.items);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load share links'));
    }
  }, [shareSearch, shareCategoryFilter]);

  const loadRecords = useCallback(async () => {
    const isDefault = !recordSearch.trim();
    if (isDefault) {
      const cached = getCached<AdminRecordRow[]>(`admin_records_${recordCategory}`);
      if (cached) setRecords(cached);
    }
    try {
      const params: Record<string, string | number> = { category: recordCategory, limit: 50 };
      if (recordSearch.trim()) params.search = recordSearch.trim();
      const res = await api.get('/admin/records', { params });
      setRecords(res.data.data.items);
      if (isDefault) {
        setCached(`admin_records_${recordCategory}`, res.data.data.items);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load tracker records'));
    }
  }, [recordCategory, recordSearch]);

  // Warm secondary tabs in background on first mount so tab switching is instant
  useEffect(() => {
    if (!getCached('admin_users_default')) loadUsers();
    if (!getCached('admin_shares_default')) loadShares();
    if (!getCached('admin_alerts')) loadAlerts();
  }, [loadUsers, loadShares, loadAlerts]);

  useEffect(() => {
    setError(null);
    if (tab === 'overview') {
      loadOverview();
      if (visitorRange !== 'custom') {
        loadVisitorStats(visitorRange);
      }
    }
    if (tab === 'users') loadUsers();
    if (tab === 'shares') loadShares();
    if (tab === 'records') loadRecords();
    if (tab === 'audit') loadAuditLogs();
    if (tab === 'alerts') loadAlerts();
    if (tab === 'settings') loadSettings();
  }, [tab, loadOverview, loadUsers, loadShares, loadRecords, loadAuditLogs, loadAlerts, loadSettings]);

  const handleToggleUserStatus = async (target: AdminUserRow) => {
    const nextStatus: UserStatus = target.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const prevUsers = users;
    const nextUsers = users.map((u) => (u.id === target.id ? { ...u, status: nextStatus } : u));
    setUsers(nextUsers);
    setCached('admin_users_default', nextUsers);
    setNotice(`User ${target.email} is now ${nextStatus}.`);
    try {
      await api.patch(`/admin/users/${target.id}/status`, { status: nextStatus });
    } catch (err) {
      setUsers(prevUsers);
      setCached('admin_users_default', prevUsers);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleRoleChange = async (target: AdminUserRow, role: RoleName) => {
    const prevUsers = users;
    const nextUsers = users.map((u) => (u.id === target.id ? { ...u, role } : u));
    setUsers(nextUsers);
    setCached('admin_users_default', nextUsers);
    setNotice(`Updated ${target.email} role to ${role}.`);
    try {
      await api.patch(`/admin/users/${target.id}/role`, { role });
    } catch (err) {
      setUsers(prevUsers);
      setCached('admin_users_default', prevUsers);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleViewActivity = async (target: AdminUserRow) => {
    setActivityModalUser(target);
    try {
      const res = await api.get(`/admin/users/${target.id}/activity`, { params: { limit: 30 } });
      setUserActivities(res.data.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleViewProfile = async (userId: string) => {
    try {
      const res = await api.get(`/admin/users/${userId}/profile`);
      setProfileModalUser(res.data.data.user);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleUnlockUser = async (userId: string, email: string) => {
    const prevUsers = users;
    const nextUsers = users.map((u) => (u.id === userId ? { ...u, lockedUntil: null, failedLoginCount: 0 } : u));
    setUsers(nextUsers);
    setCached('admin_users_default', nextUsers);
    setNotice(`Unlocked account for ${email}.`);
    try {
      await api.post(`/admin/users/${userId}/unlock`);
      if (tab === 'alerts') loadAlerts();
    } catch (err) {
      setUsers(prevUsers);
      setCached('admin_users_default', prevUsers);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleVerifyUserEmail = async (target: AdminUserRow) => {
    const prevUsers = users;
    const nextUsers = users.map((u) => (u.id === target.id ? { ...u, emailVerified: true } : u));
    setUsers(nextUsers);
    setCached('admin_users_default', nextUsers);
    setNotice(`Verified email for ${target.email}.`);
    try {
      await api.post(`/admin/users/${target.id}/verify-email`);
    } catch (err) {
      setUsers(prevUsers);
      setCached('admin_users_default', prevUsers);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleSaveUserTrackers = async () => {
    if (!trackersModalUser) return;
    const targetUser = trackersModalUser;
    const nextTrackers = editingTrackers;
    const prevUsers = users;
    const nextUsers = users.map((u) =>
      u.id === targetUser.id ? { ...u, enabledTrackers: nextTrackers } : u
    );
    setUsers(nextUsers);
    setCached('admin_users_default', nextUsers);
    setNotice(`Updated workspace trackers for ${targetUser.email}.`);
    setTrackersModalUser(null);
    try {
      await api.patch(`/admin/users/${targetUser.id}/trackers`, {
        enabledTrackers: nextTrackers,
      });
    } catch (err) {
      setUsers(prevUsers);
      setCached('admin_users_default', prevUsers);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteUser = async (target: AdminUserRow) => {
    if (!window.confirm(`Permanently delete user ${target.email} and all their records?`)) return;
    const prevUsers = users;
    const nextUsers = users.filter((u) => u.id !== target.id);
    setUsers(nextUsers);
    setCached('admin_users_default', nextUsers);
    setNotice(`Deleted user ${target.email}.`);
    try {
      await api.delete(`/admin/users/${target.id}`);
    } catch (err) {
      setUsers(prevUsers);
      setCached('admin_users_default', prevUsers);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleToggleShare = async (share: AdminShareRow) => {
    const nextActive = !share.isActive;
    const prevShares = shares;
    const nextShares = shares.map((s) => (s.id === share.id ? { ...s, isActive: nextActive } : s));
    setShares(nextShares);
    setCached('admin_shares_default', nextShares);
    setNotice(share.isActive ? 'Share link revoked.' : 'Share link reactivated.');
    try {
      await api.patch(`/admin/shares/${share.id}`, { isActive: nextActive });
    } catch (err) {
      setShares(prevShares);
      setCached('admin_shares_default', prevShares);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteShare = async (share: AdminShareRow) => {
    if (!window.confirm(`Delete share link by ${share.owner.email}?`)) return;
    const prevShares = shares;
    const nextShares = shares.filter((s) => s.id !== share.id);
    setShares(nextShares);
    setCached('admin_shares_default', nextShares);
    setNotice('Share link deleted.');
    try {
      await api.delete(`/admin/shares/${share.id}`);
    } catch (err) {
      setShares(prevShares);
      setCached('admin_shares_default', prevShares);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleDeleteRecord = async (record: AdminRecordRow) => {
    if (!window.confirm(`Delete "${record.title}" (${record.organization}) owned by ${record.user.email}?`)) return;
    const prevRecords = records;
    const nextRecords = records.filter((r) => r.id !== record.id);
    setRecords(nextRecords);
    setCached(`admin_records_${recordCategory}`, nextRecords);
    setNotice(`Deleted ${record.category} record.`);
    try {
      await api.delete(`/admin/records/${record.category}/${record.id}`);
    } catch (err) {
      setRecords(prevRecords);
      setCached(`admin_records_${recordCategory}`, prevRecords);
      setNotice(null);
      setError(getApiErrorMessage(err));
    }
  };

  const handleExportLogs = async (type: 'audit' | 'activity') => {
    try {
      const res = await api.get('/admin/logs/export', {
        params: { type },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}-logs.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export logs'));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      const res = await api.patch('/admin/settings', settings);
      setSettings(res.data.data.settings);
      setNotice('System security settings updated and logged.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const tabs: { key: TabKey; label: string; icon: React.ElementType; superOnly?: boolean }[] = [
    { key: 'overview', label: 'Overview', icon: Activity },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'shares', label: 'Share Links', icon: Link2 },
    { key: 'records', label: 'Tracker Records', icon: Database },
    { key: 'audit', label: 'Audit Logs', icon: Lock },
    { key: 'alerts', label: 'Security Alerts', icon: ShieldAlert },
    ...(isSuperAdmin ? [{ key: 'settings' as TabKey, label: 'System Settings', icon: Settings }] : []),
  ];

  return (
    <AppShell allowedRoles={['ADMIN', 'SUPER_ADMIN']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
            <p className="text-sm text-slate-600">
              Platform monitoring, user management, security alerts, and audit logs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleExportLogs('activity')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Activity CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportLogs('audit')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Audit CSV
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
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

        {tab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {[
                { label: 'Website Visits', value: overview.metrics.totalWebsiteVisits, sub: `${overview.metrics.visitsLast7Days} in last 7d` },
                { label: 'Unique Visitors', value: overview.metrics.uniqueWebsiteVisitors, sub: `${overview.metrics.loggedInUsersCount} signed-in users` },
                { label: 'Total Users', value: overview.metrics.totalUsers, sub: `${overview.metrics.verifiedUsers} verified` },
                { label: 'Active Users', value: overview.metrics.activeUsers, sub: `${overview.metrics.suspendedUsers} suspended` },
                { label: 'Registrations (7d)', value: overview.metrics.newRegistrationsLast7Days, sub: 'Last 7 days' },
                { label: 'All Tracker Records', value: overview.metrics.totalAllRecords, sub: 'Across 12 trackers' },
                { label: 'Active Share Links', value: overview.metrics.activeShareLinks, sub: `${overview.metrics.totalShareLinks} total` },
                { label: 'Share Connections', value: overview.metrics.totalShareConnections, sub: 'Viewer links' },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <p className="text-xs font-medium text-slate-500">{m.label}</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">{m.value}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{m.sub}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Website Visitor Analytics</h2>
                  <p className="text-xs text-slate-500">
                    Filter total and unique website visitors by period or custom date range.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: 'all_time', label: 'All Time' },
                      { key: 'current_month', label: 'Current Month' },
                      { key: 'last_month', label: 'Last Month' },
                      { key: 'last_6_months', label: 'Last 6 Months' },
                      { key: 'last_1_year', label: 'Last 1 Year' },
                      { key: 'custom', label: 'Custom Range' },
                    ] as { key: VisitorRangeKey; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setVisitorRange(opt.key);
                        if (opt.key !== 'custom') {
                          loadVisitorStats(opt.key);
                        }
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        visitorRange === opt.key
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {visitorRange === 'custom' && (
                <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div>
                    <label htmlFor="visitor-start" className="block text-xs font-medium text-slate-700">
                      From Date
                    </label>
                    <input
                      id="visitor-start"
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="visitor-end" className="block text-xs font-medium text-slate-700">
                      To Date
                    </label>
                    <input
                      id="visitor-end"
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!customStartDate || !customEndDate || visitorLoading}
                    onClick={() => loadVisitorStats('custom', customStartDate, customEndDate)}
                    className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {visitorLoading ? 'Loading...' : 'Apply'}
                  </button>
                </div>
              )}

              {visitorStats && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <p className="text-[11px] font-medium text-slate-500">Total Visits</p>
                      <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                        {visitorStats.totalVisits}
                      </p>
                    </div>
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3">
                      <p className="text-[11px] font-medium text-indigo-700">Unique Visitors</p>
                      <p className="mt-1 text-xl font-bold text-indigo-900 tabular-nums">
                        {visitorStats.uniqueVisitors}
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                      <p className="text-[11px] font-medium text-emerald-700">Signed-In Visits</p>
                      <p className="mt-1 text-xl font-bold text-emerald-900 tabular-nums">
                        {visitorStats.signedInVisits}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <p className="text-[11px] font-medium text-slate-500">Anonymous Visits</p>
                      <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                        {visitorStats.anonymousVisits}
                      </p>
                    </div>
                  </div>

                  <div className="h-64 w-full">
                    {visitorStats.timeline.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-sm text-slate-500">
                        No website visits recorded in this date range.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={visitorStats.timeline}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="visits" name="Total Visits" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="uniqueVisitors" name="Unique Visitors" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="text-base font-semibold text-slate-900">Records Across All 12 Trackers</h2>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.trackerBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Total Records" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="text-base font-semibold text-slate-900">User Purpose Adoption (Enabled Trackers)</h2>
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {overview.userPurposeStats.map((stat) => (
                    <div key={stat.category} className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                      <p className="truncate text-xs font-semibold text-slate-800">{stat.label}</p>
                      <p className="mt-1 text-lg font-bold text-indigo-700 tabular-nums">
                        {stat.usersEnabled} <span className="text-[11px] font-normal text-slate-500">users</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="text-base font-semibold text-slate-900">Login Trends (14 Days)</h2>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.loginTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="logins" name="Successful Logins" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="failedLogins" name="Failed Logins" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="text-base font-semibold text-slate-900">Feature Usage (14 Days)</h2>
                <div className="mt-4 space-y-2">
                  {overview.featureUsage.length === 0 ? (
                    <p className="text-sm text-slate-500">No activity recorded yet.</p>
                  ) : (
                    overview.featureUsage.slice(0, 8).map((item) => (
                      <div key={item.actionType} className="flex items-center justify-between text-sm">
                        <span className="font-mono text-xs text-slate-700">{item.actionType}</span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                          {item.count}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => {
                    setUserPage(1);
                    setUserSearch(e.target.value);
                  }}
                  placeholder="Search name or email..."
                  className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm"
                />
              </div>
              <select
                value={userRoleFilter}
                onChange={(e) => {
                  setUserPage(1);
                  setUserRoleFilter(e.target.value);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Roles</option>
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              </select>
              <select
                value={userStatusFilter}
                onChange={(e) => {
                  setUserPage(1);
                  setUserStatusFilter(e.target.value);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status &amp; Verification</th>
                    <th className="px-4 py-3">Records / Trackers</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const isLocked = Boolean(u.lockedUntil && new Date(u.lockedUntil) > new Date()) || u.failedLoginAttempts > 0;
                    return (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          {isSuperAdmin && u.id !== currentUser?.id ? (
                            <select
                              aria-label={`Role for ${u.email}`}
                              value={u.role}
                              onChange={(e) => handleRoleChange(u, e.target.value as RoleName)}
                              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                            >
                              <option value="USER">USER</option>
                              <option value="ADMIN">ADMIN</option>
                              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                            </select>
                          ) : (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                              {u.role}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                                u.status === 'ACTIVE'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {u.status}
                            </span>
                            {!u.isEmailVerified && (
                              <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                Unverified
                              </span>
                            )}
                            {isLocked && (
                              <span className="inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                                Locked ({u.failedLoginAttempts})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          <div className="font-semibold">{u.totalRecords ?? u._count.applications} records</div>
                          <div className="text-slate-500">
                            {u.enabledTrackers?.length ?? 12}/12 trackers • {u._count.shareLinks ?? 0} links
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleViewProfile(u.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <UserCircle className="h-3 w-3" /> Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => handleViewActivity(u)}
                              className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Activity
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTrackersModalUser(u);
                                setEditingTrackers(
                                  u.enabledTrackers && u.enabledTrackers.length > 0
                                    ? u.enabledTrackers
                                    : [...ALL_TRACKER_KEYS]
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                            >
                              <Sliders className="h-3 w-3" /> Trackers
                            </button>
                            {isLocked && (
                              <button
                                type="button"
                                onClick={() => handleUnlockUser(u.id, u.email)}
                                className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                              >
                                <Unlock className="h-3 w-3" /> Unlock
                              </button>
                            )}
                            {!u.isEmailVerified && (
                              <button
                                type="button"
                                onClick={() => handleVerifyUserEmail(u)}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                              >
                                <CheckCircle2 className="h-3 w-3" /> Verify
                              </button>
                            )}
                            {u.id !== currentUser?.id && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserStatus(u)}
                                  className={`rounded-md px-2 py-1 text-xs font-medium ${
                                    u.status === 'ACTIVE'
                                      ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  }`}
                                >
                                  {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                                </button>
                                {isSuperAdmin && (
                                  <button
                                    type="button"
                                    aria-label={`Delete ${u.email}`}
                                    onClick={() => handleDeleteUser(u)}
                                    className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>
                Page {userPage} of {userTotalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={userPage <= 1}
                  onClick={() => setUserPage((p) => p - 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={userPage >= userTotalPages}
                  onClick={() => setUserPage((p) => p + 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'shares' && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={shareSearch}
                  onChange={(e) => setShareSearch(e.target.value)}
                  placeholder="Search by owner name/email, title, or token..."
                  className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm"
                />
              </div>
              <select
                aria-label="Filter share links by category"
                value={shareCategoryFilter}
                onChange={(e) => setShareCategoryFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">All Categories</option>
                {TRACKER_OPTIONS.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Category / Scope</th>
                    <th className="px-4 py-3">Status &amp; Visits</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shares.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-sm text-slate-500">
                        No share links found.
                      </td>
                    </tr>
                  ) : (
                    shares.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{s.owner.name}</p>
                          <p className="text-xs text-slate-500">{s.owner.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                            {s.category}
                          </span>
                          <span className="ml-2 text-slate-600">
                            {s.scope} • {s.permission}
                          </span>
                          {s.title && <p className="mt-0.5 text-slate-500">{s.title}</p>}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${
                              s.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {s.isActive ? 'Active' : 'Revoked'}
                          </span>
                          <p className="mt-1 text-slate-500">
                            {s.visitCount} visits • {s._count.connections} connected
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <a
                              href={`/shared/${s.token}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <ExternalLink className="h-3 w-3" /> Open
                            </a>
                            <button
                              type="button"
                              onClick={() => handleToggleShare(s)}
                              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                                s.isActive
                                  ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {s.isActive ? 'Revoke' : 'Restore'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteShare(s)}
                              className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'records' && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
              <select
                aria-label="Select tracker category"
                value={recordCategory}
                onChange={(e) => setRecordCategory(e.target.value as ShareCategory)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium"
              >
                {TRACKER_OPTIONS.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  placeholder="Search title, organization, or owner email..."
                  className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Title / Role</th>
                    <th className="px-4 py-3">Organization / Institute</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Status &amp; Deadline</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                        No records found for this tracker.
                      </td>
                    </tr>
                  ) : (
                    records.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">{r.title}</td>
                        <td className="px-4 py-3 text-slate-700">{r.organization}</td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-medium text-slate-800">{r.user.name}</p>
                          <p className="text-slate-500">{r.user.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            {r.status}
                          </span>
                          <p className="mt-1 text-slate-500">
                            {new Date(r.closingDate).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(r)}
                            className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-800">
                      {log.admin ? `${log.admin.email} (${log.admin.role})` : 'System'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{log.targetId}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {log.details ? JSON.stringify(log.details) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'alerts' && alerts && (
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Locked or High-Risk Accounts
              </h2>
              {alerts.lockedOrAtRiskUsers.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No locked or at-risk accounts.</p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100 text-sm">
                  {alerts.lockedOrAtRiskUsers.map((u) => (
                    <li key={u.id} className="flex items-center justify-between gap-3 py-2">
                      <span>
                        <strong>{u.email}</strong> ({u.failedLoginAttempts} failed attempts)
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-red-600">
                          {u.lockedUntil ? `Locked until ${new Date(u.lockedUntil).toLocaleString()}` : 'At risk'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUnlockUser(u.id, u.email)}
                          className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          <Unlock className="h-3 w-3" /> Unlock
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Failed Logins &amp; Lockouts (24h)
              </h2>
              {alerts.recentSecurityEvents.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No suspicious events in the last 24 hours.</p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100 text-xs">
                  {alerts.recentSecurityEvents.map((ev) => (
                    <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span>
                        <strong className="font-mono text-red-700">{ev.actionType}</strong> —{' '}
                        {ev.user.email} (IP: {ev.ipAddress || 'unknown'})
                      </span>
                      <span className="text-slate-500">{new Date(ev.timestamp).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {tab === 'settings' && isSuperAdmin && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <h2 className="text-base font-semibold text-slate-900">
              Super Admin Security Configuration
            </h2>
            <div>
              <label htmlFor="maxFailed" className="block text-sm font-medium text-slate-700">
                Max Failed Login Attempts Before Lockout
              </label>
              <input
                id="maxFailed"
                type="number"
                min={1}
                max={20}
                value={settings.maxFailedLoginAttempts}
                onChange={(e) =>
                  setSettings({ ...settings, maxFailedLoginAttempts: Number(e.target.value) })
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="lockoutMins" className="block text-sm font-medium text-slate-700">
                Lockout Duration (Minutes)
              </label>
              <input
                id="lockoutMins"
                type="number"
                min={1}
                max={1440}
                value={settings.lockoutDurationMinutes}
                onChange={(e) =>
                  setSettings({ ...settings, lockoutDurationMinutes: Number(e.target.value) })
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="idleMins" className="block text-sm font-medium text-slate-700">
                Session Idle Timeout (Minutes)
              </label>
              <input
                id="idleMins"
                type="number"
                min={5}
                max={1440}
                value={settings.sessionIdleTimeoutMinutes}
                onChange={(e) =>
                  setSettings({ ...settings, sessionIdleTimeoutMinutes: Number(e.target.value) })
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={settings.requireEmailVerification}
                onChange={(e) =>
                  setSettings({ ...settings, requireEmailVerification: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Require Email Verification Before Full Access
            </label>

            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Save System Settings
            </button>
          </form>
        )}
      </div>

      {activityModalUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Activity Log: {activityModalUser.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Metadata only — private user notes/feedback are excluded per privacy policy.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close activity log"
                onClick={() => setActivityModalUser(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100 text-xs">
              {userActivities.length === 0 ? (
                <p className="py-4 text-slate-500">No activity logs found for this user.</p>
              ) : (
                userActivities.map((act) => (
                  <div key={act.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <span className="font-mono font-semibold text-indigo-700">{act.actionType}</span>{' '}
                      <span className="text-slate-600">({act.entity})</span>
                      {act.ipAddress && <span className="ml-2 text-slate-400">IP: {act.ipAddress}</span>}
                    </div>
                    <span className="text-slate-500">{new Date(act.timestamp).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {trackersModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Manage Trackers: {trackersModalUser.name}
                </h2>
                <p className="text-xs text-slate-500">{trackersModalUser.email}</p>
              </div>
              <button
                type="button"
                aria-label="Close trackers modal"
                onClick={() => setTrackersModalUser(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <TrackerPreferencesSelector
              selected={editingTrackers}
              onChange={setEditingTrackers}
            />

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setTrackersModalUser(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveUserTrackers}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Save User Trackers
              </button>
            </div>
          </div>
        </div>
      )}
      {profileModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3.5">
                {profileModalUser.avatarUrl ? (
                  <img
                    src={profileModalUser.avatarUrl}
                    alt={profileModalUser.name}
                    className="h-14 w-14 rounded-full object-cover ring-2 ring-indigo-100"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
                    {profileModalUser.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{profileModalUser.name}</h2>
                  <p className="text-xs text-slate-600">{profileModalUser.email}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {profileModalUser.role}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        profileModalUser.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {profileModalUser.status}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        profileModalUser.isEmailVerified
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {profileModalUser.isEmailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close profile modal"
                onClick={() => setProfileModalUser(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {profileModalUser.headline && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Headline</p>
                <p className="mt-1 text-sm font-medium text-slate-900">{profileModalUser.headline}</p>
              </div>
            )}

            {profileModalUser.bio && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">About</p>
                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-700">{profileModalUser.bio}</p>
              </div>
            )}

            {profileModalUser.experienceSummary && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Experience &amp; Education</p>
                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-700">
                  {profileModalUser.experienceSummary}
                </p>
              </div>
            )}

            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs sm:grid-cols-2">
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="h-4 w-4 text-slate-400" />
                <span>Joined: {new Date(profileModalUser.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Activity className="h-4 w-4 text-slate-400" />
                <span>
                  Last login:{' '}
                  {profileModalUser.lastLoginAt
                    ? new Date(profileModalUser.lastLoginAt).toLocaleString()
                    : 'Never'}
                </span>
              </div>
              {profileModalUser.phone && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span>{profileModalUser.phone}</span>
                </div>
              )}
              {profileModalUser.locationName && (
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span>{profileModalUser.locationName}</span>
                </div>
              )}
            </div>

            {profileModalUser.skills.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Skills</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {profileModalUser.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(profileModalUser.linkedinUrl || profileModalUser.githubUrl || profileModalUser.portfolioUrl) && (
              <div className="flex flex-wrap gap-2 text-xs">
                {profileModalUser.linkedinUrl && (
                  <a
                    href={profileModalUser.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {profileModalUser.githubUrl && (
                  <a
                    href={profileModalUser.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    GitHub <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {profileModalUser.portfolioUrl && (
                  <a
                    href={profileModalUser.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Portfolio <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Enabled Trackers ({profileModalUser.enabledTrackers.length}/12) &amp; Visits ({profileModalUser._count.siteVisits ?? 0})
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {profileModalUser.enabledTrackers.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
