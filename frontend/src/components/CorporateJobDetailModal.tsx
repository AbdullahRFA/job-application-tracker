'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  MapPin,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { CorporateJobApplication } from '@/types';
import { CountdownBadge } from './CountdownBadge';

interface CorporateJobDetailModalProps {
  job: CorporateJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: CorporateJobApplication) => void;
  onDelete: (job: CorporateJobApplication) => void;
}

const COMPANY_TYPE_LABELS: Record<CorporateJobApplication['companyType'], string> = {
  MNC: 'Multinational (MNC)',
  LOCAL_CONGLOMERATE: 'Local Conglomerate',
  FMCG: 'FMCG',
  THIRD_PARTY_AGENCY: 'Third-Party Agency',
};

const ROLE_TRACK_LABELS: Record<CorporateJobApplication['roleTrack'], string> = {
  MANAGEMENT_TRAINEE: 'Management Trainee (MT)',
  TERRITORY_SALES_TSO: 'Territory Sales (TSO/ASE)',
  FUNCTIONAL_EXECUTIVE: 'Functional Executive',
  FACTORY_SUPPLY_CHAIN: 'Factory / Supply Chain',
  THIRD_PARTY_PAYROLL: 'Third-Party Payroll',
};

export function CorporateJobDetailModal({
  job,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: CorporateJobDetailModalProps) {
  if (!job) return null;

  const isTerminal = job.status === 'OFFER_RECEIVED' || job.status === 'REJECTED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="corp-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="h-2 w-full bg-gradient-to-r from-sky-500 to-blue-600" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
              <Briefcase className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="corp-detail-title" className="text-xl font-bold text-slate-900">
                  {job.postName}
                </h2>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                  {COMPANY_TYPE_LABELS[job.companyType]}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {ROLE_TRACK_LABELS[job.roleTrack]}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-slate-600">{job.companyName}</p>
              {(job.businessUnitSbu || job.directEmployer) && (
                <p className="text-xs text-slate-500">
                  {[job.businessUnitSbu, job.directEmployer ? `Payroll: ${job.directEmployer}` : null]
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
              {job.compliance.isThirdPartyPayroll && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5" /> 3rd-Party Payroll
                </span>
              )}
              {job.compliance.isManagementTrainee && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                  MT Fast-Track
                </span>
              )}
              {job.atsPortalType && (
                <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
                  ATS: {job.atsPortalType}
                </span>
              )}
            </div>
            <CountdownBadge
              deadline={job.closingDate}
              status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
            />
          </div>

          {job.compliance.reminders.length > 0 && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900">
              <p className="font-semibold">Corporate / MNC Recruitment Reminders:</p>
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
                <Calendar className="h-3.5 w-3.5 text-sky-600" /> Closing &amp; Experience Window
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                Closes: {new Date(job.closingDate).toLocaleString()}
              </p>
              {job.ageAndExpWindow && (
                <p className="mt-0.5 text-xs text-slate-500">{job.ageAndExpWindow}</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Banknote className="h-3.5 w-3.5 text-emerald-600" /> Compensation &amp; Workweek
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.salaryPackage || 'Negotiable'}
              </p>
              {job.workweekSchedule && (
                <p className="mt-0.5 text-xs text-slate-500">{job.workweekSchedule}</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-rose-500" /> Location &amp; SBU
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.workLocation || 'Not specified'}
              </p>
              {job.businessUnitSbu && (
                <p className="mt-0.5 text-xs text-slate-500">SBU: {job.businessUnitSbu}</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Building2 className="h-3.5 w-3.5 text-indigo-500" /> Tools &amp; Bond
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.technicalTools || 'Standard Office Suite'}
              </p>
              {job.serviceBondOrNotice && (
                <p className="mt-0.5 text-xs text-amber-700">{job.serviceBondOrNotice}</p>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            {job.degreeAndCgpaReq && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Degree &amp; CGPA Criteria</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.degreeAndCgpaReq}</p>
              </div>
            )}
            {job.assessmentStages && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Assessment Stages</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.assessmentStages}</p>
              </div>
            )}
            {job.salesKpisAndProbation && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Sales KPIs &amp; Probation</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.salesKpisAndProbation}</p>
              </div>
            )}
            {job.benefitsSummary && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Benefits</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.benefitsSummary}</p>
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
                Open Career / ATS Portal <ExternalLink className="h-3.5 w-3.5" />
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
