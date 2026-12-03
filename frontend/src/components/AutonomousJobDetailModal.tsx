'use client';

import React from 'react';
import {
  AlertTriangle,
  Award,
  Banknote,
  Building2,
  Calendar,
  ExternalLink,
  FileCheck2,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { CountdownBadge } from './CountdownBadge';
import { AutonomousJobApplication } from '@/types';

interface Props {
  job: AutonomousJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: AutonomousJobApplication) => void;
  onDelete: (job: AutonomousJobApplication) => void;
}

export function AutonomousJobDetailModal({
  job,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  if (!job) return null;

  const isTerminal = job.status === 'OFFER_JOINED' || job.status === 'REJECTED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500 to-teal-600" />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{job.postName}</h2>
              <p className="text-sm font-medium text-slate-600">{job.organizationName}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-semibold text-cyan-800">
                  {job.appointmentType.replaceAll('_', ' ')}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  Exam: {job.examAuthority.replaceAll('_', ' ')}
                </span>
                <CountdownBadge
                  deadline={job.closingDate}
                  status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6 text-sm">
          {job.compliance.reminders.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Autonomous &amp; Utility Body Compliance Checklist
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-900">
                {job.compliance.reminders.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Building2 className="h-3.5 w-3.5" /> Body Type &amp; Tenure
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.bodyType.replaceAll('_', ' ')}
                {job.contractDurationRule ? ` • ${job.contractDurationRule}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Banknote className="h-3.5 w-3.5" /> Pay Scale &amp; Fee
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.payScaleType || 'As per service rules'}
                {job.applicationFee ? ` • Fee: ${job.applicationFee}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Award className="h-3.5 w-3.5" /> Min CGPA &amp; Accreditation
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.minCgpaRule || 'Not specified'}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <FileCheck2 className="h-3.5 w-3.5" /> Exam Pattern
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.examAuthority.replaceAll('_', ' ')}
                {job.examPattern ? ` — ${job.examPattern}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" /> Age &amp; District Quota
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.ageLimitRule || 'Standard 30 yrs'}
                {job.districtQuotaRule ? ` • ${job.districtQuotaRule}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5" /> Closing Deadline
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {new Date(job.closingDate).toLocaleString()}
              </p>
            </div>
          </div>

          {job.degreeAccreditationRule && (
            <div>
              <div className="text-xs font-semibold text-slate-500">
                Degree / BAETE / UGC / IEB Requirement
              </div>
              <p className="mt-0.5 text-slate-800">{job.degreeAccreditationRule}</p>
            </div>
          )}

          {job.notes && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-semibold text-slate-500">Private Notes</div>
              <p className="mt-1 whitespace-pre-wrap text-slate-700">{job.notes}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {job.portalUrl && (
              <a
                href={job.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
              >
                Open Apply Portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {job.circularUrl && (
              <a
                href={job.circularUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                View Circular <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {canEdit && (
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(job);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(job);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700"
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
