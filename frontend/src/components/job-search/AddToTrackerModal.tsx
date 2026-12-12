'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { DiscoveredJob } from '@/types/jobSearch';

interface AddToTrackerModalProps {
  open: boolean;
  savedJobId: string | null;
  job: DiscoveredJob | null;
  onClose: () => void;
  onCreated: () => Promise<void>;
  onError: (msg: string) => void;
}

export function AddToTrackerModal({
  open,
  savedJobId,
  job,
  onClose,
  onCreated,
  onError,
}: AddToTrackerModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState('NOT_APPLIED_YET');
  const [salaryRange, setSalaryRange] = useState('');
  const [action, setAction] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !job) return;
    setCompanyName(job.company.slice(0, 120));
    setJobRole(job.title.slice(0, 120));
    const defaultDt = job.deadline
      ? new Date(job.deadline)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const offset = defaultDt.getTimezoneOffset() * 60_000;
    setDeadline(new Date(defaultDt.getTime() - offset).toISOString().slice(0, 16));
    setStatus('NOT_APPLIED_YET');
    setSalaryRange((job.salaryRange ?? '').slice(0, 120));
    setAction(`Apply via ${job.sourceName}`.slice(0, 1000));
  }, [open, job]);

  if (!open || !job) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let targetSavedId = savedJobId;
      if (!targetSavedId) {
        const saveRes = await api.post('/saved-jobs', { jobId: job.id });
        targetSavedId = saveRes.data.data.savedJob.id;
      }
      await api.post(`/saved-jobs/${targetSavedId}/create-application`, {
        companyName: companyName.trim().slice(0, 120),
        jobRole: jobRole.trim().slice(0, 120),
        deadline: new Date(deadline).toISOString(),
        status,
        jobPostLink: job.applicationUrl,
        jobDescription: job.description.slice(0, 9500),
        salaryRange: salaryRange.trim().slice(0, 120) || null,
        action: action.trim().slice(0, 1000) || null,
      });
      await onCreated();
      onClose();
    } catch (err) {
      onError(getApiErrorMessage(err, 'Failed to add job to application tracker'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Confirm Add to Application Tracker</h2>
            <p className="text-xs text-slate-500">
              Review prefilled fields before creating a tracked application record.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Company *</label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Job Role *</label>
            <input
              type="text"
              required
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Deadline *</label>
              <input
                type="datetime-local"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Initial Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NOT_APPLIED_YET">Not applied yet</option>
                <option value="APPLIED">Applied</option>
                <option value="IN_PROGRESS">In Progress</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Salary Range</label>
              <input
                type="text"
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Next Action</label>
              <input
                type="text"
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Adding...' : 'Confirm & Add to Tracker'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
