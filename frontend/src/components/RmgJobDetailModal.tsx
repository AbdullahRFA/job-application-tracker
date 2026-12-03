'use client';

import React from 'react';
import {
  AlertTriangle,
  Award,
  Banknote,
  Building2,
  Calendar,
  ExternalLink,
  Factory,
  MapPin,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { CountdownBadge } from './CountdownBadge';
import { RmgJobApplication } from '@/types';

interface Props {
  job: RmgJobApplication | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit: (job: RmgJobApplication) => void;
  onDelete: (job: RmgJobApplication) => void;
}

export function RmgJobDetailModal({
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
        <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 to-amber-600" />
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700 ring-1 ring-orange-200">
              <Factory className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{job.postName}</h2>
              <p className="text-sm font-medium text-slate-600">{job.companyName}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                  {job.employerType.replaceAll('_', ' ')}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {job.productCategory.replaceAll('_', ' ')}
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
                RMG &amp; Textile Environment Alerts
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
                <Building2 className="h-3.5 w-3.5" /> Department
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.department.replaceAll('_', ' ')}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> Industrial Zone &amp; Commute
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.industrialZone || 'Location N/A'}
                {job.transportOrFoodFacility ? ' • Staff Bus / Food Provided' : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5" /> Workweek &amp; Hours
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.workweekRule || 'As per company policy'}
                {job.shiftOrPeakHours ? ` • ${job.shiftOrPeakHours}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Banknote className="h-3.5 w-3.5" /> Salary &amp; Closing
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.salaryPackage || 'Negotiable'} • {new Date(job.closingDate).toLocaleDateString()}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Award className="h-3.5 w-3.5" /> Degree / MT Rule
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.degreeAlignment || 'Not specified'}
                {job.ageOrBondRule ? ` • ${job.ageOrBondRule}` : ''}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" /> Buyer Portfolio
              </div>
              <p className="mt-0.5 font-medium text-slate-800">
                {job.buyerPortfolio || 'General / All Buyers'}
              </p>
            </div>
          </div>

          {job.technicalSkills && (
            <div>
              <div className="text-xs font-semibold text-slate-500">Technical Skills / ERP</div>
              <p className="mt-0.5 text-slate-800">{job.technicalSkills}</p>
            </div>
          )}

          {job.auditStandards && (
            <div>
              <div className="text-xs font-semibold text-slate-500">Compliance &amp; Audit Standards</div>
              <p className="mt-0.5 text-slate-800">{job.auditStandards}</p>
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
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
