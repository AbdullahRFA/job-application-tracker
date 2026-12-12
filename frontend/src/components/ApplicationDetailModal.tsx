'use client';

import React from 'react';
import {
  Briefcase,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  Mail,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Application, ApplicationStatus, CompanyTier } from '@/types';
import { CountdownBadge } from './CountdownBadge';

interface ApplicationDetailModalProps {
  application: Application | null;
  onClose: () => void;
  onEdit: (app: Application) => void;
  onDelete: (app: Application) => void;
}

const TIER_STYLES: Record<CompanyTier, { label: string; classes: string }> = {
  TIER_1: {
    label: 'Tier 1 • Top Priority',
    classes: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200',
  },
  TIER_2: {
    label: 'Tier 2 • Standard',
    classes: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  },
  TIER_3: {
    label: 'Tier 3 • Backup',
    classes: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200',
  },
};

const STATUS_STYLES: Record<ApplicationStatus, { label: string; classes: string }> = {
  NOT_APPLIED_YET: {
    label: 'Not applied yet',
    classes: 'bg-slate-100 text-slate-700',
  },
  APPLIED: {
    label: 'Applied',
    classes: 'bg-blue-50 text-blue-700',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    classes: 'bg-amber-50 text-amber-800',
  },
  PRELIMINARY_SCHEDULED: {
    label: 'Schedule for Preliminary',
    classes: 'bg-cyan-50 text-cyan-700',
  },
  WRITTEN_SCHEDULED: {
    label: 'Schedule for Written',
    classes: 'bg-violet-50 text-violet-700',
  },
  INTERVIEW_SCHEDULED: {
    label: 'Schedule for Interview',
    classes: 'bg-purple-50 text-purple-700',
  },
  OFFER_RECEIVED: {
    label: 'Offer Received',
    classes: 'bg-emerald-50 text-emerald-700',
  },
  REJECTED: {
    label: 'Rejected',
    classes: 'bg-rose-50 text-rose-700',
  },
  WITHDRAWN: {
    label: 'Withdrawn',
    classes: 'bg-zinc-100 text-zinc-600',
  },
};

export function ApplicationDetailModal({
  application,
  onClose,
  onEdit,
  onDelete,
}: ApplicationDetailModalProps) {
  if (!application) return null;

  const tierStyle = TIER_STYLES[application.tier];
  const statusStyle = STATUS_STYLES[application.status];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Top gradient header */}
        <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/70 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
                {application.companyName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="detail-modal-title" className="text-xl font-bold text-slate-900">
                    {application.companyName}
                  </h2>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${tierStyle.classes}`}>
                    {tierStyle.label}
                  </span>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-600">
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                  {application.jobRole}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close application details"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyle.classes}`}>
              {statusStyle.label}
            </span>
            <CountdownBadge deadline={application.deadline} status={application.status} />
            {application.jobPostLink && (
              <a
                href={application.jobPostLink}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
              >
                Open Job Post
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Clock className="h-3.5 w-3.5 text-indigo-500" />
                Application Deadline
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {new Date(application.deadline).toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-emerald-500" />
                Approximate Joining Date
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {application.approxJoiningDate
                  ? new Date(application.approxJoiningDate).toLocaleDateString()
                  : 'Not specified'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Mail className="h-3.5 w-3.5 text-sky-500" />
                HR Contact
              </p>
              {application.hrContact ? (
                <a
                  href={`mailto:${application.hrContact}`}
                  className="mt-1 block truncate text-sm font-semibold text-indigo-600 hover:underline"
                >
                  {application.hrContact}
                </a>
              ) : (
                <p className="mt-1 text-sm text-slate-500">Not specified</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Next Action
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {application.action || 'No next action set'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:col-span-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Briefcase className="h-3.5 w-3.5 text-emerald-600" />
                Actual / Expected Salary Range
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {application.salaryRange || 'Not specified'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <FileText className="h-3.5 w-3.5 text-indigo-500" />
              Job Description
            </h3>
            {application.jobDescription ? (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {application.jobDescription}
              </p>
            ) : (
              <p className="mt-2 text-sm italic text-slate-400">
                No job description added yet. Click Edit to add one.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-800">
              <Lock className="h-3.5 w-3.5" />
              Private Feedback &amp; Notes
            </h3>
            {application.feedback ? (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {application.feedback}
              </p>
            ) : (
              <p className="mt-2 text-sm italic text-slate-500">No private notes recorded.</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
            <span>Created: {new Date(application.createdAt).toLocaleString()}</span>
            <span>Last Modified: {new Date(application.updatedAt).toLocaleString()}</span>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(application);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(application);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Application
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
