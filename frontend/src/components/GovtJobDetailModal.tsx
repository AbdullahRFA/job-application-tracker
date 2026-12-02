'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  ExternalLink,
  FileCheck2,
  Landmark,
  MapPin,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { GovtJobApplication } from '@/types';
import { CountdownBadge } from './CountdownBadge';

interface GovtJobDetailModalProps {
  job: GovtJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: GovtJobApplication) => void;
  onDelete: (job: GovtJobApplication) => void;
}

export function GovtJobDetailModal({
  job,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: GovtJobDetailModalProps) {
  if (!job) return null;

  const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="govt-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="border-b border-slate-200 bg-gradient-to-r from-emerald-50 via-white to-indigo-50 px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <Landmark className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 id="govt-detail-title" className="text-lg sm:text-xl font-bold text-slate-900 break-words">
                  {job.postName}
                </h2>
                <p className="text-sm font-medium text-slate-600 break-words">{job.ministryOrDept}</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close modal"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {job.grade && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {job.grade}
              </span>
            )}
            {job.vacancies && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {job.vacancies} Vacancies
              </span>
            )}
            <CountdownBadge
              deadline={job.closingDate}
              status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
            />
          </div>
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 text-sm">
          {/* Authenticity Check Banner */}
          <div
            className={`rounded-xl border p-3.5 text-xs ${
              job.authenticity.status === 'VERIFIED'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : job.authenticity.status === 'WARNING'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {job.authenticity.status === 'VERIFIED' ? (
                <>
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Official Circular Verified (.gov.bd / .teletalk.com.bd + Memo No.)
                </>
              ) : job.authenticity.status === 'WARNING' ? (
                <>
                  <ShieldAlert className="h-4 w-4 text-red-600" />
                  Red Flag Warning: Check Authenticity
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Unverified Circular (Add Memo No. &amp; Official URL)
                </>
              )}
            </div>
            {job.authenticity.warnings.length > 0 && (
              <ul className="mt-1.5 list-disc pl-5 space-y-0.5">
                {job.authenticity.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-indigo-500" /> Closing Date
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {new Date(job.closingDate).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Banknote className="h-3.5 w-3.5 text-emerald-600" /> Fee &amp; Payment
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.feeAmount || 'N/A'} {job.paymentMethod ? `(${job.paymentMethod})` : ''}
              </p>
              {job.feePaymentDeadline && (
                <p className="mt-0.5 text-[11px] text-amber-700">
                  Fee Due: {new Date(job.feePaymentDeadline).toLocaleString()}
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-rose-500" /> Eligible Districts
              </p>
              <p className="mt-1 font-medium text-slate-800">{job.eligibleDistricts || 'Not specified'}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <FileCheck2 className="h-3.5 w-3.5 text-sky-600" /> Memo Number (স্মারক নং)
              </p>
              <p className="mt-1 font-mono text-xs font-semibold text-slate-900">
                {job.memoNumber || 'Not recorded'}
              </p>
            </div>
          </div>

          {(job.educationReq || job.experienceSkills || job.ageLimit) && (
            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Eligibility &amp; Age
              </h3>
              {job.ageLimit && (
                <p className="text-xs text-slate-700">
                  <strong>Age Limit:</strong> {job.ageLimit}
                  {job.ageCutoffDate && ` (as of ${new Date(job.ageCutoffDate).toLocaleDateString()})`}
                </p>
              )}
              {job.educationReq && (
                <p className="text-xs text-slate-700 whitespace-pre-wrap">
                  <strong>Education:</strong> {job.educationReq}
                </p>
              )}
              {job.experienceSkills && (
                <p className="text-xs text-slate-700 whitespace-pre-wrap">
                  <strong>Experience &amp; Skills:</strong> {job.experienceSkills}
                </p>
              )}
            </div>
          )}

          {(job.quotaRules || job.docSpecs || job.notes) && (
            <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs text-slate-700">
              {job.quotaRules && (
                <p>
                  <strong>Quota Rules:</strong> {job.quotaRules}
                </p>
              )}
              {job.docSpecs && (
                <p>
                  <strong>Document &amp; Photo Specs:</strong> {job.docSpecs}
                </p>
              )}
              {job.notes && (
                <p className="whitespace-pre-wrap">
                  <strong>Notes:</strong> {job.notes}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {job.portalUrl && (
              <a
                href={job.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Open Application Portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {job.circularPdfUrl && (
              <a
                href={job.circularPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Circular PDF <ExternalLink className="h-3.5 w-3.5" />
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
