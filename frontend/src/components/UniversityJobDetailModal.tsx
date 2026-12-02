'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  MapPin,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { UniversityJobApplication } from '@/types';
import { CountdownBadge } from './CountdownBadge';

interface UniversityJobDetailModalProps {
  job: UniversityJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: UniversityJobApplication) => void;
  onDelete: (job: UniversityJobApplication) => void;
}

const SUBMISSION_MODE_LABELS: Record<UniversityJobApplication['submissionMode'], string> = {
  ONLINE_AND_HARDCOPY: 'Online + Hardcopy Sets',
  HARDCOPY_ONLY: 'Hardcopy Only (Post / Registrar)',
  ONLINE_ONLY: 'Online Career Portal Only',
  EMAIL: 'Email Application',
};

const POST_TYPE_LABELS: Record<UniversityJobApplication['postType'], string> = {
  PERMANENT: 'Permanent (Revenue)',
  CONTRACTUAL: 'Contractual',
  AD_HOC: 'Ad-hoc',
  TEMPORARY: 'Temporary',
  LEAVE_VACANCY: 'Leave Vacancy',
};

export function UniversityJobDetailModal({
  job,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: UniversityJobDetailModalProps) {
  if (!job) return null;

  const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="univ-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="h-2 w-full bg-gradient-to-r from-violet-600 to-fuchsia-600" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 ring-1 ring-violet-200">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="univ-detail-title" className="text-xl font-bold text-slate-900">
                  {job.postName}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    job.sector === 'PUBLIC'
                      ? 'bg-violet-50 text-violet-700'
                      : 'bg-sky-50 text-sky-700'
                  }`}
                >
                  {job.sector === 'PUBLIC' ? 'Public Univ' : 'Private Univ'}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {POST_TYPE_LABELS[job.postType]}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-slate-600">{job.universityName}</p>
              {(job.department || job.faculty) && (
                <p className="text-xs text-slate-500">
                  {[job.department, job.faculty].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-label="Close detail modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6 text-sm">
          {/* Compliance & Deadlines Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {job.thirdDivisionBan && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5" /> No 3rd Division Allowed
                </span>
              )}
              {job.nocRequired && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                  <CheckCircle2 className="h-3.5 w-3.5" /> NOC Required
                </span>
              )}
              {job.prescribedFormRequired && (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200">
                  <FileCheck2 className="h-3.5 w-3.5" /> Prescribed Form
                </span>
              )}
            </div>
            <CountdownBadge
              deadline={job.closingDate}
              status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
            />
          </div>

          {job.compliance.reminders.length > 0 && (
            <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-xs text-violet-900">
              <p className="font-semibold">Key Circular Rules &amp; Reminders:</p>
              <ul className="mt-1 list-disc pl-5 space-y-0.5">
                {job.compliance.reminders.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Key Grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-violet-600" /> Closing &amp; Hardcopy Deadlines
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                Closes: {new Date(job.closingDate).toLocaleString()}
              </p>
              {job.hardcopyDeadline && (
                <p className="mt-0.5 text-xs text-amber-700">
                  Hardcopy Due: {new Date(job.hardcopyDeadline).toLocaleString()}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Banknote className="h-3.5 w-3.5 text-emerald-600" /> Pay Scale / Salary &amp; Fee
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.payScaleOrSalary || 'Not specified'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Fee: {job.feeAmount || 'N/A'} {job.paymentMethod ? `(${job.paymentMethod})` : ''}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Building2 className="h-3.5 w-3.5 text-sky-600" /> Submission Mode
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {SUBMISSION_MODE_LABELS[job.submissionMode]}
              </p>
              {job.hardcopySets != null && (
                <p className="mt-0.5 text-xs text-slate-600">
                  Required Hardcopy Sets: {job.hardcopySets}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-rose-500" /> Campus &amp; Reference
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.campusLocation || 'Main Campus'}
              </p>
              {job.memoOrRefNumber && (
                <p className="mt-0.5 text-xs text-slate-500">Ref/Memo: {job.memoOrRefNumber}</p>
              )}
            </div>
          </div>

          {/* Academic & Research Details */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <BookOpen className="h-3.5 w-3.5 text-violet-600" /> Academic &amp; Research Criteria
            </h3>
            {job.degreeSubjectAlignment && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Degree &amp; Subject Alignment</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.degreeSubjectAlignment}</p>
              </div>
            )}
            {job.minCgpaRules && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Minimum CGPA / GPA Rules</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.minCgpaRules}</p>
              </div>
            )}
            {job.publicationsReq && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Publications &amp; Research</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.publicationsReq}</p>
              </div>
            )}
            {job.experienceReq && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Teaching / Administrative Experience</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.experienceReq}</p>
              </div>
            )}
            {job.enclosuresChecklist && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Required Enclosures &amp; Attestation</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.enclosuresChecklist}</p>
              </div>
            )}
            {job.notes && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Notes</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.notes}</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {job.portalOrEmail && (
              <a
                href={
                  job.portalOrEmail.includes('@') && !job.portalOrEmail.startsWith('http')
                    ? `mailto:${job.portalOrEmail}`
                    : job.portalOrEmail
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                {job.portalOrEmail.includes('@') && !job.portalOrEmail.startsWith('http')
                  ? `Email: ${job.portalOrEmail}`
                  : 'Open Application Portal'}{' '}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {job.circularUrl && (
              <a
                href={job.circularUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Circular <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {job.prescribedFormUrl && (
              <a
                href={job.prescribedFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100"
              >
                Prescribed Form <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {canEdit && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(job);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(job);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
