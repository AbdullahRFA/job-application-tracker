'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Download,
  Lock,
  Search,
  Settings,
  ShieldAlert,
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
import { useAuth } from '@/context/AuthContext';
import { api, getApiErrorMessage } from '@/lib/api';
import { ActivityLog, AuditLog, RoleName, SystemSettings, UserStatus } from '@/types';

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
  _count: { applications: number };
}

interface AdminOverviewData {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    newRegistrationsLast7Days: number;
    totalApplications: number;
  };
  loginTrends: { date: string; logins: number; failedLogins: number }[];
  featureUsage: { actionType: string; count: number }[];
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

type TabKey = 'overview' | 'users' | 'audit' | 'alerts' | 'settings';

export default function AdminConsolePage() {
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const [tab, setTab] = useState<TabKey>('overview');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);

  const [activityModalUser, setActivityModalUser] = useState<AdminUserRow | null>(null);
  const [userActivities, setUserActivities] = useState<ActivityLog[]>([]);

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [alerts, setAlerts] = useState<AlertsData | null>(null);
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.get('/admin/overview');
      setOverview(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin overview'));
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const params: Record<string, string | number> = { page: userPage, limit: 15 };
      if (userSearch.trim()) params.search = userSearch.trim();
      if (userRoleFilter) params.role = userRoleFilter;
      if (userStatusFilter) params.status = userStatusFilter;
      const res = await api.get('/admin/users', { params });
      setUsers(res.data.data.items);
      setUserTotalPages(res.data.data.pagination.totalPages);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load users'));
    }
  }, [userPage, userSearch, userRoleFilter, userStatusFilter]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const res = await api.get('/admin/audit-logs', { params: { limit: 50 } });
      setAuditLogs(res.data.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load audit logs'));
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    try {
      const res = await api.get('/admin/alerts');
      setAlerts(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load security alerts'));
    }
  }, []);

  const loadSettings = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      const res = await api.get('/admin/settings');
      setSettings(res.data.data.settings);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load system settings'));
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    setError(null);
    if (tab === 'overview') loadOverview();
    if (tab === 'users') loadUsers();
    if (tab === 'audit') loadAuditLogs();
    if (tab === 'alerts') loadAlerts();
    if (tab === 'settings') loadSettings();
  }, [tab, loadOverview, loadUsers, loadAuditLogs, loadAlerts, loadSettings]);

  const handleToggleUserStatus = async (target: AdminUserRow) => {
    const nextStatus: UserStatus = target.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await api.patch(`/admin/users/${target.id}/status`, { status: nextStatus });
      setNotice(`User ${target.email} is now ${nextStatus}.`);
      loadUsers();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleRoleChange = async (target: AdminUserRow, role: RoleName) => {
    try {
      await api.patch(`/admin/users/${target.id}/role`, { role });
      setNotice(`Updated ${target.email} role to ${role}.`);
      loadUsers();
    } catch (err) {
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
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {[
                { label: 'Total Users', value: overview.metrics.totalUsers },
                { label: 'Active Users', value: overview.metrics.activeUsers },
                { label: 'Suspended Users', value: overview.metrics.suspendedUsers },
                { label: 'New Registrations (7d)', value: overview.metrics.newRegistrationsLast7Days },
                { label: 'Total Applications', value: overview.metrics.totalApplications },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <p className="text-xs font-medium text-slate-500">{m.label}</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">{m.value}</p>
                </div>
              ))}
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
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Apps</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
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
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{u._count.applications}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewActivity(u)}
                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Activity
                          </button>
                          {u.id !== currentUser?.id && (
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u)}
                              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                                u.status === 'ACTIVE'
                                  ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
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
                    <li key={u.id} className="flex items-center justify-between py-2">
                      <span>
                        <strong>{u.email}</strong> ({u.failedLoginAttempts} failed attempts)
                      </span>
                      <span className="text-xs text-red-600">
                        {u.lockedUntil ? `Locked until ${new Date(u.lockedUntil).toLocaleString()}` : 'At risk'}
                      </span>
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
    </AppShell>
  );
}
