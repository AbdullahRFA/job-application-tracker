'use client';

import React, { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { Application, ApplicationStatus, CompanyTier } from '@/types';

interface ApplicationModalProps {
  open: boolean;
  initial?: Application | null;
  shareToken?: string;
  onClose: () => void;
  onSaved: () => void;
}

function toLocalDateTimeInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const offsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

function toLocalDateInput(iso?: string | null): string {
  if (!iso) return '';
  return new Date(iso).toISOString().slice(0, 10);
}

const SCHEDULED_STATUS_LABELS: Partial<Record<ApplicationStatus, string>> = {
  PRELIMINARY_SCHEDULED: 'Preliminary Exam Date & Time (Expected / Exact)',
  WRITTEN_SCHEDULED: 'Written Exam Date & Time (Expected / Exact)',
  INTERVIEW_SCHEDULED: 'Interview Date & Time (Expected / Exact)',
};

export function ApplicationModal({ open, initial, shareToken, onClose, onSaved }: ApplicationModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [tier, setTier] = useState<CompanyTier>('TIER_2');
  const [jobRole, setJobRole] = useState('');
  const [deadline, setDeadline] = useState(toLocalDateTimeInput());
  const [status, setStatus] = useState<ApplicationStatus>('APPLIED');
  const [scheduledStageDate, setScheduledStageDate] = useState('');
  const [jobPostLink, setJobPostLink] = useState('');
  const [hrContact, setHrContact] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [approxJoiningDate, setApproxJoiningDate] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [feedback, setFeedback] = useState('');
  const [action, setAction] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      if (initial) {
        setCompanyName(initial.companyName);
        setTier(initial.tier);
        setJobRole(initial.jobRole);
        setDeadline(toLocalDateTimeInput(initial.deadline));
        setStatus(initial.status);
        setScheduledStageDate(
          initial.scheduledStageDate ? toLocalDateTimeInput(initial.scheduledStageDate) : ''
        );
        setJobPostLink(initial.jobPostLink ?? '');
        setHrContact(initial.hrContact ?? '');
        setJobDescription(initial.jobDescription ?? '');
        setApproxJoiningDate(toLocalDateInput(initial.approxJoiningDate));
        setSalaryRange(initial.salaryRange ?? '');
        setFeedback(initial.feedback ?? '');
        setAction(initial.action ?? '');
      } else {
        setCompanyName('');
        setTier('TIER_2');
        setJobRole('');
        setDeadline(toLocalDateTimeInput());
        setStatus('APPLIED');
        setScheduledStageDate('');
        setJobPostLink('');
        setHrContact('');
        setJobDescription('');
        setApproxJoiningDate('');
        setSalaryRange('');
        setFeedback('');
        setAction('');
      }
    }
  }, [open, initial]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = {
      companyName,
      tier,
      jobRole,
      deadline: new Date(deadline).toISOString(),
      status,
      jobPostLink: jobPostLink.trim() || null,
      hrContact: hrContact.trim() || null,
      jobDescription: jobDescription.trim() || null,
      approxJoiningDate: approxJoiningDate ? new Date(`${approxJoiningDate}T00:00:00.000Z`).toISOString() : null,
      scheduledStageDate:
        SCHEDULED_STATUS_LABELS[status] && scheduledStageDate
          ? new Date(scheduledStageDate).toISOString()
          : null,
      salaryRange: salaryRange.trim() || null,
      feedback: feedback.trim() || null,
      action: action.trim() || null,
    };

    try {
      if (shareToken) {
        if (initial) {
          await api.patch(`/shares/public/${shareToken}/applications/${initial.id}`, payload);
        } else {
          await api.post(`/shares/public/${shareToken}/applications`, payload);
        }
      } else if (initial) {
        await api.patch(`/applications/${initial.id}`, payload);
      } else {
        await api.post('/applications', payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save application'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 id="app-modal-title" className="text-lg font-semibold text-slate-900">
            {initial ? 'Edit Job Application' : 'Add Job Application'}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="companyName" className="block text-sm font-medium text-slate-700">
                Company Name *
              </label>
              <input
                id="companyName"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g., Google"
              />
            </div>

            <div>
              <label htmlFor="jobRole" className="block text-sm font-medium text-slate-700">
                Job Role *
              </label>
              <input
                id="jobRole"
                type="text"
                required
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g., Backend Engineer"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="tier" className="block text-sm font-medium text-slate-700">
                Company Tier
              </label>
              <select
                id="tier"
                value={tier}
                onChange={(e) => setTier(e.target.value as CompanyTier)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="TIER_1">Tier 1 (Top Priority)</option>
                <option value="TIER_2">Tier 2 (Standard)</option>
                <option value="TIER_3">Tier 3 (Backup)</option>
              </select>
            </div>

            <div>
              <label htmlFor="status" className="block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="NOT_APPLIED_YET">Not applied yet</option>
                <option value="APPLIED">Applied</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="PRELIMINARY_SCHEDULED">Schedule for Preliminary</option>
                <option value="WRITTEN_SCHEDULED">Schedule for Written</option>
                <option value="INTERVIEW_SCHEDULED">Schedule for Interview</option>
                <option value="OFFER_RECEIVED">Offer Received</option>
                <option value="REJECTED">Rejected</option>
                <option value="WITHDRAWN">Withdrawn</option>
              </select>
            </div>

            <div>
              <label htmlFor="deadline" className="block text-sm font-medium text-slate-700">
                Deadline (Local) *
              </label>
              <input
                id="deadline"
                type="datetime-local"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {SCHEDULED_STATUS_LABELS[status] && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5">
              <label htmlFor="scheduledStageDate" className="block text-sm font-semibold text-indigo-900">
                {SCHEDULED_STATUS_LABELS[status]}
              </label>
              <input
                id="scheduledStageDate"
                type="datetime-local"
                value={scheduledStageDate}
                onChange={(e) => setScheduledStageDate(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm"
              />
              <p className="mt-1 text-xs text-indigo-700">
                Enter the exact or expected date &amp; time. If within 7 days, it will appear on your Dashboard with a live countdown.
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="jobPostLink" className="block text-sm font-medium text-slate-700">
                Job Post URL
              </label>
              <input
                id="jobPostLink"
                type="url"
                value={jobPostLink}
                onChange={(e) => setJobPostLink(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="https://careers.example.com/123"
              />
            </div>

            <div>
              <label htmlFor="hrContact" className="block text-sm font-medium text-slate-700">
                HR Contact Email
              </label>
              <input
                id="hrContact"
                type="email"
                value={hrContact}
                onChange={(e) => setHrContact(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="recruiter@example.com"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="action" className="block text-sm font-medium text-slate-700">
                Next Action
              </label>
              <input
                id="action"
                type="text"
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g., Prepare system design round"
              />
            </div>

            <div>
              <label htmlFor="approxJoiningDate" className="block text-sm font-medium text-slate-700">
                Approximate Joining Date <span className="text-xs text-slate-500">(Optional)</span>
              </label>
              <input
                id="approxJoiningDate"
                type="date"
                value={approxJoiningDate}
                onChange={(e) => setApproxJoiningDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="salaryRange" className="block text-sm font-medium text-slate-700">
              Actual / Expected Salary Range <span className="text-xs text-slate-500">(Optional)</span>
            </label>
            <input
              id="salaryRange"
              type="text"
              value={salaryRange}
              onChange={(e) => setSalaryRange(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="e.g., 40000, 50k-70k BDT, Negotiable, or free"
            />
          </div>

          <div>
            <label htmlFor="jobDescription" className="block text-sm font-medium text-slate-700">
              Job Description <span className="text-xs text-slate-500">(Optional)</span>
            </label>
            <textarea
              id="jobDescription"
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Paste key responsibilities, tech stack, or requirements..."
            />
          </div>

          <div>
            <label htmlFor="feedback" className="block text-sm font-medium text-slate-700">
              Private Feedback / Notes <span className="text-xs text-slate-500">(Hidden from Admins)</span>
            </label>
            <textarea
              id="feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Interview takeaways, compensation notes..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : initial ? 'Save Changes' : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
