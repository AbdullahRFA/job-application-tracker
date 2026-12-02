'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  ExternalLink,
  Globe,
  MapPin,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { NgoJobApplication } from '@/types';
import { CountdownBadge } from './CountdownBadge';

interface NgoJobDetailModalProps {
  job: NgoJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: NgoJobApplication) => void;
  onDelete: (job: NgoJobApplication) => void;
}

const ORG_TYPE_LABELS: Record<NgoJobApplication['orgType'], string> = {
  INGO: 'International NGO (INGO)',
  LOCAL_NGO: 'Local / National NGO',
  UN_AGENCY: 'UN Agency',
  DONOR_AGENCY: 'Donor / Development Partner',
};

const CONTRACT_TYPE_LABELS: Record<NgoJobApplication['contractType'], string> = {
  FIXED_TERM_PROJECT: 'Fixed-Term / Project',
  CORE_REGULAR: 'Core / Regular',
  EMERGENCY_RESPONSE: 'Emergency Response',
  CONSULTANCY: 'Consultancy',
};

export function NgoJobDetailModal({
  job,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: NgoJobDetailModalProps) {
  if (!job) return null;

  const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ngo-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="h-2 w-full bg-gradient-to-r from-teal-500 to-cyan-600" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200">
              <Globe className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="ngo-detail-title" className="text-xl font-bold text-slate-900">
                  {job.postName}
                </h2>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                  {ORG_TYPE_LABELS[job.orgType]}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {CONTRACT_TYPE_LABELS[job.contractType]}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-slate-600">{job.organizationName}</p>
              {(job.projectName || job.donorName) && (
                <p className="text-xs text-slate-500">
                  {[job.projectName, job.donorName ? `Donor: ${job.donorName}` : null]
                    .filter(Boolean)
                    .join(' • ')}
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {job.isRollingBasis && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5" /> Rolling Basis (Apply Early)
                </span>
              )}
              {job.safeguardingPseahRequired && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" /> PSEAH / Safeguarding
                </span>
              )}
              {job.motorcycleLicenseRequired && (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  BRTA Motorcycle License
                </span>
              )}
            </div>
            <CountdownBadge
              deadline={job.closingDate}
              status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
            />
          </div>

          {job.compliance.reminders.length > 0 && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-900">
              <p className="font-semibold">Development Sector Reminders:</p>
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
                <Calendar className="h-3.5 w-3.5 text-teal-600" /> Deadline &amp; Contract
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                Closes: {new Date(job.closingDate).toLocaleString()}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Duration: {job.contractDuration || 'Not specified'}
                {job.renewableOnFunding ? ' (Renewable on funding)' : ''}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Banknote className="h-3.5 w-3.5 text-emerald-600" /> Salary / Band &amp; Nationality
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.salaryOrBand || 'Not specified'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {job.nationalityRule || 'National Staff'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-rose-500" /> Duty Station &amp; Field Travel
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.dutyStation || 'Not specified'}
              </p>
              {job.travelPercentage && (
                <p className="mt-0.5 text-xs text-slate-500">Travel: {job.travelPercentage}</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs font-semibold text-slate-500">Thematic Area &amp; Tools</p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.thematicArea || 'General Development'}
              </p>
              {job.digitalTools && (
                <p className="mt-0.5 text-xs text-slate-500">Tools: {job.digitalTools}</p>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            {job.experienceYears && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Experience Required</p>
                <p className="text-slate-700">{job.experienceYears}</p>
              </div>
            )}
            {job.languageAndDialect && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Language &amp; Dialect</p>
                <p className="text-slate-700">{job.languageAndDialect}</p>
              </div>
            )}
            {job.benefitsSummary && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Benefits</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.benefitsSummary}</p>
              </div>
            )}
            {job.diversityNote && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Diversity &amp; Inclusion</p>
                <p className="text-slate-700">{job.diversityNote}</p>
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
