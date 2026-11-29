'use client';

import React, { useEffect, useState } from 'react';
import { Download, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';
import { api, getApiErrorMessage } from '@/lib/api';

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [emailRemindersOptIn, setEmailRemindersOptIn] = useState(user?.emailRemindersOptIn || false);
  const [aiOptIn, setAiOptIn] = useState(user?.aiOptIn || false);
  const [saving, setSaving] = useState(false);
  const [testingReminder, setTestingReminder] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmailRemindersOptIn(user.emailRemindersOptIn);
      setAiOptIn(user.aiOptIn);
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await api.patch('/auth/me', {
        name,
        emailRemindersOptIn,
        aiOptIn,
      });
      setUser(res.data.data.user);
      setMessage('Profile & privacy preferences saved.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTestReminder = async () => {
    setTestingReminder(true);
    setMessage(null);
    setError(null);
    try {
      const res = await api.post('/reminders/test-mine');
      setMessage(res.data.message);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to send test reminder'));
    } finally {
      setTestingReminder(false);
    }
  };

  const handleExportData = async () => {
    try {
      const res = await api.get('/auth/me/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'my-job-tracker-data.json');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export personal data'));
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        'Are you sure you want to delete your account? Your data will be scheduled for permanent purge within 30 days.'
      )
    ) {
      return;
    }
    try {
      await api.delete('/auth/me');
      await logout('Your account has been scheduled for deletion.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete account'));
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profile &amp; Privacy</h1>
          <p className="text-sm text-slate-600">
            Manage your account details, notification opt-ins, and personal data rights.
          </p>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {message && (
          <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={emailRemindersOptIn}
                onChange={(e) => setEmailRemindersOptIn(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">Email deadline reminders</p>
                <p className="text-xs text-slate-500">
                  Opt in to receive email reminders when application deadlines are approaching.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={aiOptIn}
                onChange={(e) => setAiOptIn(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">Future AI / RAG Assistant Opt-In</p>
                <p className="text-xs text-slate-500">
                  Allow the upcoming Phase 2 AI module to index your non-private application data.
                </p>
              </div>
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
            <button
              type="button"
              disabled={testingReminder}
              onClick={handleTestReminder}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {testingReminder ? 'Sending...' : 'Send Test Reminder'}
            </button>
          </div>
        </form>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Personal Data &amp; Account Deletion</h2>
          <p className="text-sm text-slate-600">
            Export a full copy of your profile, job applications, and activity history, or request
            account deletion (purged within 30 days).
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export My Data (JSON)
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              Delete Account
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
