'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  ExternalLink,
  MapPin,
  Pencil,
  Ruler,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { DefenseJobApplication } from '@/types';
import { CountdownBadge } from './CountdownBadge';

interface DefenseJobDetailModalProps {
  job: DefenseJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: DefenseJobApplication) => void;
  onDelete: (job: DefenseJobApplication) => void;
}

const BRANCH_LABELS: Record<DefenseJobApplication['forceBranch'], string> = {
  ARMY: 'Bangladesh Army',
  NAVY: 'Bangladesh Navy',
  AIR_FORCE: 'Bangladesh Air Force',
  BGB: 'BGB',
  COAST_GUARD: 'Coast Guard',
  ANSAR_VDP: 'Ansar & VDP',
  POLICE: 'Bangladesh Police',
  FIRE_SERVICE: 'Fire Service',
};

const ENTRY_LABELS: Record<DefenseJobApplication['entryLevel'], string> = {
  COMMISSIONED_OFFICER: 'Commissioned Officer',
  SPECIAL_COMMISSION_DSSC: 'Special Commission (DSSC)',
  SI_SERGEANT: 'Police SI / Sergeant',
  SOLDIER_SAINIK_CONSTABLE: 'Soldier / Constable',
};

export function DefenseJobDetailModal({
  job,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: DefenseJobDetailModalProps) {
  if (!job) return null;

  const isTerminal = job.status === 'SELECTED' || job.status === 'REJECTED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="def-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="h-2 w-full bg-gradient-to-r from-rose-600 to-red-600" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-rose-200">
              <Shield className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="def-detail-title" className="text-xl font-bold text-slate-900">
                  {job.postOrCourseName}
                </h2>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                  {BRANCH_LABELS[job.forceBranch]}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {ENTRY_LABELS[job.entryLevel]}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-slate-600">{job.forceName}</p>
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
              {job.compliance.strictUnmarried && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5" /> Strictly Unmarried
                </span>
              )}
              {job.compliance.requiresIssb && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                  4-Day ISSB
                </span>
              )}
              {job.drivingLicenseRequired && (
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                  Motorcycle License
                </span>
              )}
            </div>
            <CountdownBadge
              deadline={job.closingDate}
              status={isTerminal ? 'OFFER_RECEIVED' : 'APPLIED'}
            />
          </div>

          {job.compliance.reminders.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900">
              <p className="font-semibold">Zero-Tolerance Service Reminders:</p>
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
                <Ruler className="h-3.5 w-3.5 text-rose-600" /> Physical Standards
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                Height: {job.heightReq || 'See circular'}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Chest: {job.chestReq || 'N/A'} • {job.weightBmiRule || 'BMI chart'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-indigo-600" /> Age Bracket &amp; Closing
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                Age: {job.ageBracket || 'See circular'}
                {job.ageCutoffDate ? ` (as of ${new Date(job.ageCutoffDate).toLocaleDateString()})` : ''}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Closes: {new Date(job.closingDate).toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" /> District Quota &amp; Reporting
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {job.permanentDistrict ? `${job.permanentDistrict} District` : 'All Districts'}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {job.reportingVenue || 'Venue N/A'}
                {job.reportingDateTime ? ` • ${new Date(job.reportingDateTime).toLocaleString()}` : ''}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Banknote className="h-3.5 w-3.5 text-emerald-600" /> Application Fee
              </p>
              <p className="mt-1 font-semibold text-slate-900">{job.feeAmount || 'N/A'}</p>
              <p className="mt-0.5 text-xs text-slate-500">{job.paymentMethod || 'See circular'}</p>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            {job.eyesightAndMedical && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Eyesight &amp; Medical Fitness</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.eyesightAndMedical}</p>
              </div>
            )}
            {job.educationGpaReq && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Academic &amp; GPA Criteria</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.educationGpaReq}</p>
              </div>
            )}
            {job.selectionStages && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Selection Stages</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.selectionStages}</p>
              </div>
            )}
            {job.requiredDocuments && (
              <div>
                <p className="text-xs font-semibold text-slate-700">Mandatory Documents on Test Day</p>
                <p className="whitespace-pre-wrap text-slate-700">{job.requiredDocuments}</p>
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
                Open Official Portal <ExternalLink className="h-3.5 w-3.5" />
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
