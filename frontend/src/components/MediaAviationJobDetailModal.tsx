'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  ExternalLink,
  Film,
  MapPin,
  Pencil,
  Plane,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { CountdownBadge } from './CountdownBadge';
import { MediaAviationJobApplication } from '@/types';

interface Props {
  job: MediaAviationJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: MediaAviationJobApplication) => void;
  onDelete: (job: MediaAviationJobApplication) => void;
}

export function MediaAviationJobDetailModal({
  job,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  if (!job) return null;

  const isTerminal = job.status === 'OFFER_RECEIVED' || job.status === 'REJECTED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-fuchsia-500 to-purple-600" />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200">
              <Plane className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{job.postName}</h2>
              <p className="text-sm font-medium text-slate-600">{job.organizationName}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-fuchsia-50 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-800">
                  {job.sector.replaceAll('_', ' ')}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {job.hiringMode.replaceAll('_', ' ')}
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
                Sector Standards &amp; Screening Checklist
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
                <ShieldCheck className="h-3.5 w-3.5" /> CAAB / Medical / License
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.caabLicenseOrMedical || 'Not required'}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Film className="h-3.5 w-3.5" /> Track &amp; Tools / Beat
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.departmentOrRoleTrack || 'General'}
                {job.beatOrSoftwareSkills ? ` • ${job.beatOrSoftwareSkills}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> Location &amp; Shift Roster
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.workLocation || 'Location N/A'}
                {job.shiftRosterRule ? ` • ${job.shiftRosterRule}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Banknote className="h-3.5 w-3.5" /> Compensation &amp; Bond
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.compensationBreakdown || 'Negotiable'}
                {job.serviceBondRule ? ` • ${job.serviceBondRule}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" /> Physical / Age / Marital
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {[job.physicalGroomingRule, job.ageAndMaritalRule].filter(Boolean).join(' • ') ||
                  'Standard'}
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

          {(job.auditionOrWalkInDateTime || job.auditionOrWalkInVenue) && (
            <div className="rounded-xl border border-fuchsia-200 bg-fuchsia-50/50 p-3.5 text-xs text-fuchsia-900">
              <span className="font-bold">Audition / Walk-In Schedule:</span>{' '}
              {job.auditionOrWalkInDateTime
                ? new Date(job.auditionOrWalkInDateTime).toLocaleString()
                : 'See circular'}
              {job.auditionOrWalkInVenue ? ` at ${job.auditionOrWalkInVenue}` : ''}
            </div>
          )}

          {job.portfolioOrShowreelReq && (
            <div>
              <div className="text-xs font-semibold text-slate-500">
                Portfolio / Showreel / Byline Requirements
              </div>
              <p className="mt-0.5 text-slate-800">{job.portfolioOrShowreelReq}</p>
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-50 px-3 py-1.5 text-xs font-semibold text-fuchsia-700 hover:bg-fuchsia-100"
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-fuchsia-700"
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
