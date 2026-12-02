'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  BookOpen,
  Calendar,
  ExternalLink,
  Landmark,
  MapPin,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { BankJobApplication } from '@/types';
import { CountdownBadge } from './CountdownBadge';

interface BankJobDetailModalProps {
  job: BankJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: BankJobApplication) => void;
  onDelete: (job: BankJobApplication) => void;
}

const BANK_CATEGORY_LABELS: Record<BankJobApplication['bankCategory'], string> = {
  GOVT_BSC: 'Govt / State-Owned (BB BSC)',
  PRIVATE_COMMERCIAL: 'Private Commercial',
  ISLAMIC: 'Islamic Bank',
  FOREIGN: 'Foreign Bank',
  SPECIALIZED_GOVT: 'Specialized Govt Bank',
};

const CAREER_TRACK_LABELS: Record<BankJobApplication['careerTrack'], string> = {
  MTO_PO: 'MTO / Probationary Officer',
  OFFICER_GENERAL: 'Officer / TAO (General)',
  CASH_TRACK: 'Cash Officer / TAO (Cash)',
  IT_SPECIALIZED: 'IT / Law / Specialized',
  SALES_AGENT_SME: 'Sales / Agent / SME Field',
};

export function BankJobDetailModal({
  job,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: BankJobDetailModalProps) {
  if (!job) return null;

  const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bank-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="h-2 w-full bg-gradient-to-r from-amber-500 to-orange-600" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
              <Landmark className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="bank-detail-title" className="text-xl font-bold text-slate-900">
                  {job.postName}
                </h2>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {BANK_CATEGORY_LABELS[job.bankCategory]}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {CAREER_TRACK_LABELS[job.careerTrack]}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-slate-600">{job.bankName}</p>
              <p className="text-xs text-slate-500">
                {job.isPermanent ? 'Permanent Core Banking' : 'Contractual / Target-Based'}
                {job.bbJobId ? ` • BB Job ID: ${job.bbJobId}` : ''}
              </p>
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {job.thirdDivisionBan && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5" /> No 3rd Division
                </span>
              )}
              {job.compliance.isBbCentralized && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                  BB CV ID
                </span>
              )}
              {job.cleanCibRequired && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" /> Clean CIB
                </span>
              )}
            </div>
            <CountdownBadge
              deadline={job.closingDate}
              status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
            />
          </div>

          {job.compliance.reminders.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
              <p className="font-semibold">Bank Recruitment Reminders:</p>
              <ul className="mt-1 list-disc pl-5 space-y-0.5">
                {job.compliance.reminders.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-amber-600" /> Closing &amp; Result Cutoff
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                Closes: {new Date(job.closingDate).toLocaleString()}
              </p>
              {job.resultCutoffDate && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Result Cutoff: {new Date(job.resultCutoffDate).toLocaleDateString()}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Banknote className="h-3.5 w-3.5 text-emerald-600" /> Salary / Grade &amp; Fee
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.salaryOrGrade || 'Not specified'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Fee: {job.feeAmount || 'Free'} {job.paymentMethod ? `(${job.paymentMethod})` : ''}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-rose-500" /> Posting &amp; Age Limit
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.postingScope || 'Anywhere in Bangladesh'}
              </p>
              {job.ageLimit && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Age: {job.ageLimit}
                  {job.ageCutoffDate
                    ? ` (as of ${new Date(job.ageCutoffDate).toLocaleDateString()})`
                    : ''}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs font-semibold text-slate-500">Service Bond &amp; Admit Window</p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.serviceBondDetails || 'No bond specified'}
              </p>
              {job.admitCardWindow && (
                <p className="mt-0.5 text-xs text-amber-700">Admit: {job.admitCardWindow}</p>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <BookOpen className="h-3.5 w-3.5 text-amber-600" /> Academic &amp; Extra Requirements
            </h3>
            {job.minDegreeAndSubject && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Minimum Degree &amp; Subject</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.minDegreeAndSubject}</p>
              </div>
            )}
            {job.minCgpaRules && (
              <div>
                <p className="text-xs font-semibold text-slate-700">CGPA / GPA Rules</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.minCgpaRules}</p>
              </div>
            )}
            {job.extraRequirements && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Extra Requirements</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.extraRequirements}</p>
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
            {job.portalUrl && (
              <a
                href={job.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Open Application Portal <ExternalLink className="h-3.5 w-3.5" />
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
