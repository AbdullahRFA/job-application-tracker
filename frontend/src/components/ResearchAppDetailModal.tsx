'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  BookOpen,
  Calendar,
  ExternalLink,
  FlaskConical,
  Mail,
  MapPin,
  Pencil,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { CountdownBadge } from './CountdownBadge';
import { ResearchApplication } from '@/types';

interface Props {
  app: ResearchApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (app: ResearchApplication) => void;
  onDelete: (app: ResearchApplication) => void;
}

export function ResearchAppDetailModal({
  app,
  canEdit = true,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  if (!app) return null;

  const isTerminal = app.status === 'OFFER_OR_COMPLETED' || app.status === 'REJECTED_OR_DROPPED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 to-violet-600" />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{app.projectTitle}</h2>
              <p className="text-sm font-medium text-slate-600">{app.institutionName}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                  {app.track.replaceAll('_', ' ')}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {app.fundingType.replaceAll('_', ' ')}
                </span>
                <CountdownBadge
                  deadline={app.closingDate}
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
          {app.compliance.reminders.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Research, Supervisor &amp; Submission Checklist
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-900">
                {app.compliance.reminders.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 text-xs">
            <div className="flex items-start gap-2">
              <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <p className="font-semibold text-slate-700">Supervisor / PI</p>
                <p className="text-slate-600">
                  {app.supervisorName || 'Not specified'} ({app.outreachStatus.replaceAll('_', ' ')})
                </p>
                {app.supervisorEmail && (
                  <a
                    href={`mailto:${app.supervisorEmail}`}
                    className="inline-flex items-center gap-1 text-indigo-600 hover:underline mt-0.5"
                  >
                    <Mail className="h-3 w-3" /> {app.supervisorEmail}
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold text-slate-700">Stipend / Grant</p>
                <p className="text-slate-600">{app.stipendOrGrant || 'Not specified'}</p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
              <div>
                <p className="font-semibold text-slate-700">Proposal / SOP Status</p>
                <p className="text-slate-600">{app.proposalOrSopStatus || 'Not specified'}</p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div>
                <p className="font-semibold text-slate-700">LORs &amp; Test Scores</p>
                <p className="text-slate-600">
                  {app.lorStatus || 'LORs N/A'} {app.testScoresReq ? `• ${app.testScoresReq}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold text-slate-700">Country / Location</p>
                <p className="text-slate-600">{app.countryOrLocation || 'Not specified'}</p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold text-slate-700">Deadline</p>
                <p className="text-slate-600">{new Date(app.closingDate).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {(app.researchArea || app.methodologyOrTools || app.feeWaiverOrFee || app.ethicsOrIrbReq) && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2 text-slate-700">
              {app.researchArea && (
                <div>
                  <span className="font-semibold">Research Area:</span> {app.researchArea}
                </div>
              )}
              {app.methodologyOrTools && (
                <div>
                  <span className="font-semibold">Methodology / Tools:</span> {app.methodologyOrTools}
                </div>
              )}
              {app.feeWaiverOrFee && (
                <div>
                  <span className="font-semibold">Application Fee / Waiver:</span> {app.feeWaiverOrFee}
                </div>
              )}
              {app.ethicsOrIrbReq && (
                <div className="font-semibold text-amber-800">
                  Ethics Board / IRB / Biosafety Approval Required
                </div>
              )}
            </div>
          )}

          {app.notes && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 whitespace-pre-wrap">
              <p className="font-semibold text-slate-900 mb-1">Research Notes</p>
              {app.notes}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-3">
              {app.portalUrl && (
                <a
                  href={app.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Open Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {app.circularUrl && (
                <a
                  href={app.circularUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Lab / Call Page <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {canEdit && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(app);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDelete(app);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
