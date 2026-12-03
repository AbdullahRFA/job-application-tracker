'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  AutonomousAppointmentType,
  AutonomousBodyType,
  AutonomousExamAuthority,
  AutonomousJobApplication,
  AutonomousJobStatus,
} from '@/types';

interface Props {
  open: boolean;
  initial?: AutonomousJobApplication | null;
  shareToken?: string;
  onClose: () => void;
  onSaved: () => void;
}

const BODY_TYPES: { value: AutonomousBodyType; label: string }[] = [
  { value: 'POWER_UTILITY', label: 'Power Utility (DESCO, DPDC, BPDB, PGCB, NESCO)' },
  { value: 'OIL_GAS_MINERAL', label: 'Oil, Gas & Mineral (Petrobangla, Titas, BGFCL)' },
  { value: 'WATER_TELECOM_AVIATION', label: 'Water, Telecom & Aviation (WASA, BTRC, CAAB)' },
  { value: 'REGULATORY_INVESTMENT_RESEARCH', label: 'Regulatory / Research (BEZA, BIDA, BAEC, BSCIC)' },
];

const APPOINTMENT_TYPES: { value: AutonomousAppointmentType; label: string }[] = [
  { value: 'CONTRACTUAL_RENEWABLE', label: 'Contractual (Renewable 3–5 yrs up to age 60)' },
  { value: 'PERMANENT_REVENUE', label: 'Permanent (Revenue Budget / CPF & Gratuity)' },
  { value: 'PROJECT_ADHOC', label: 'Project / Ad-hoc' },
];

const EXAM_AUTHORITIES: { value: AutonomousExamAuthority; label: string }[] = [
  { value: 'BUET', label: 'BUET (Engineering / Technical)' },
  { value: 'IBA_DU', label: 'IBA, University of Dhaka (Admin / Finance / HR)' },
  { value: 'MIST', label: 'MIST' },
  { value: 'OWN_BOARD', label: 'Own Recruitment Board' },
  { value: 'TELETALK_OR_OTHER', label: 'Teletalk / Other' },
];

const STATUSES: { value: AutonomousJobStatus; label: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet' },
  { value: 'APPLIED_FEE_PAID', label: 'Applied (Fee Paid)' },
  { value: 'PRELIMINARY_MCQ', label: 'Preliminary MCQ' },
  { value: 'WRITTEN_TECH_EXAM', label: 'Written / Technical Exam' },
  { value: 'VIVA_AND_NOC_CHECK', label: 'Viva & NOC Verification' },
  { value: 'FINAL_MERIT_LIST', label: 'Final Merit List' },
  { value: 'OFFER_JOINED', label: 'Offer / Joined' },
  { value: 'REJECTED', label: 'Rejected' },
];

function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export function AutonomousJobModal({ open, initial, shareToken, onClose, onSaved }: Props) {
  const [organizationName, setOrganizationName] = useState('');
  const [postName, setPostName] = useState('');
  const [bodyType, setBodyType] = useState<AutonomousBodyType>('POWER_UTILITY');
  const [appointmentType, setAppointmentType] =
    useState<AutonomousAppointmentType>('CONTRACTUAL_RENEWABLE');
  const [contractDurationRule, setContractDurationRule] = useState('');
  const [payScaleType, setPayScaleType] = useState('');
  const [minCgpaRule, setMinCgpaRule] = useState('');
  const [degreeAccreditationRule, setDegreeAccreditationRule] = useState('');
  const [examAuthority, setExamAuthority] = useState<AutonomousExamAuthority>('BUET');
  const [examPattern, setExamPattern] = useState('');
  const [applicationFee, setApplicationFee] = useState('');
  const [ageLimitRule, setAgeLimitRule] = useState('');
  const [districtQuotaRule, setDistrictQuotaRule] = useState('');
  const [nocRequired, setNocRequired] = useState(true);
  const [portalUrl, setPortalUrl] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<AutonomousJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setOrganizationName(initial.organizationName);
      setPostName(initial.postName);
      setBodyType(initial.bodyType);
      setAppointmentType(initial.appointmentType);
      setContractDurationRule(initial.contractDurationRule ?? '');
      setPayScaleType(initial.payScaleType ?? '');
      setMinCgpaRule(initial.minCgpaRule ?? '');
      setDegreeAccreditationRule(initial.degreeAccreditationRule ?? '');
      setExamAuthority(initial.examAuthority);
      setExamPattern(initial.examPattern ?? '');
      setApplicationFee(initial.applicationFee ?? '');
      setAgeLimitRule(initial.ageLimitRule ?? '');
      setDistrictQuotaRule(initial.districtQuotaRule ?? '');
      setNocRequired(initial.nocRequired);
      setPortalUrl(initial.portalUrl ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toDateTimeLocal(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setOrganizationName('');
      setPostName('');
      setBodyType('POWER_UTILITY');
      setAppointmentType('CONTRACTUAL_RENEWABLE');
      setContractDurationRule('');
      setPayScaleType('');
      setMinCgpaRule('');
      setDegreeAccreditationRule('');
      setExamAuthority('BUET');
      setExamPattern('');
      setApplicationFee('');
      setAgeLimitRule('');
      setDistrictQuotaRule('');
      setNocRequired(true);
      setPortalUrl('');
      setCircularUrl('');
      setClosingDate('');
      setStatus('NOT_APPLIED_YET');
      setNotes('');
    }
    setError(null);
  }, [initial, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        organizationName,
        postName,
        bodyType,
        appointmentType,
        contractDurationRule: contractDurationRule || null,
        payScaleType: payScaleType || null,
        minCgpaRule: minCgpaRule || null,
        degreeAccreditationRule: degreeAccreditationRule || null,
        examAuthority,
        examPattern: examPattern || null,
        applicationFee: applicationFee || null,
        ageLimitRule: ageLimitRule || null,
        districtQuotaRule: districtQuotaRule || null,
        nocRequired,
        portalUrl: portalUrl || null,
        circularUrl: circularUrl || null,
        closingDate: new Date(closingDate).toISOString(),
        status,
        notes: notes || null,
      };

      if (shareToken) {
        if (initial) {
          await api.patch(`/shares/public/${shareToken}/autonomous-jobs/${initial.id}`, payload);
        } else {
          await api.post(`/shares/public/${shareToken}/autonomous-jobs`, payload);
        }
      } else if (initial) {
        await api.patch(`/autonomous-jobs/${initial.id}`, payload);
      } else {
        await api.post('/autonomous-jobs', payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save autonomous/utility circular'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initial ? 'Edit Autonomous / Utility Circular' : 'Add Autonomous / Utility Circular'}
            </h2>
            <p className="text-xs text-slate-500">
              Track DESCO/DPDC/PGCB/Petrobangla/BTRC tenure, corporate pay scale, BUET/IBA exams, CGPA/BAETE, and NOC rules.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Organization / Utility Body *
              </label>
              <input
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g., PGCB, DESCO, DPDC, Petrobangla, BTRC, BEZA"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Post / Designation *
              </label>
              <input
                required
                value={postName}
                onChange={(e) => setPostName(e.target.value)}
                placeholder="e.g., Assistant Engineer (EEE), SAE, Assistant Director"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Body Type</label>
              <select
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value as AutonomousBodyType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              >
                {BODY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AutonomousJobStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 1. Tenure & Pay Scale */}
          <div className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-900">
              1. Appointment Tenure &amp; Pay Scale Structure
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Appointment Type
                </label>
                <select
                  value={appointmentType}
                  onChange={(e) => setAppointmentType(e.target.value as AutonomousAppointmentType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                >
                  {APPOINTMENT_TYPES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Contract Duration &amp; Benefits (CPF / Gratuity)
                </label>
                <input
                  value={contractDurationRule}
                  onChange={(e) => setContractDurationRule(e.target.value)}
                  placeholder="e.g., 5 yrs renewable to age 60, CPF + Gratuity"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pay Scale &amp; Utility Allowances
                </label>
                <input
                  value={payScaleType}
                  onChange={(e) => setPayScaleType(e.target.value)}
                  placeholder="e.g., Corporate Pay Scale + 50-60% House Rent + Technical Allowance / National Grade-9"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 2. Academic & Exam Authority */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              2. Academic CGPA, Exam Authority &amp; Quota
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Minimum CGPA / Division Rule
                </label>
                <input
                  value={minCgpaRule}
                  onChange={(e) => setMinCgpaRule(e.target.value)}
                  placeholder="e.g., CGPA >= 3.50/4.00, SSC/HSC GPA 4.00+, no 3rd div"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Degree, BAETE / UGC / IEB Rule
                </label>
                <input
                  value={degreeAccreditationRule}
                  onChange={(e) => setDegreeAccreditationRule(e.target.value)}
                  placeholder="e.g., B.Sc. EEE/ME/CE/CSE (BAETE/UGC) or IEB member"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Exam Conducting Authority
                </label>
                <select
                  value={examAuthority}
                  onChange={(e) => setExamAuthority(e.target.value as AutonomousExamAuthority)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                >
                  {EXAM_AUTHORITIES.map((ex) => (
                    <option key={ex.value} value={ex.value}>
                      {ex.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Exam Pattern &amp; Fee
                </label>
                <input
                  value={examPattern}
                  onChange={(e) => setExamPattern(e.target.value)}
                  placeholder="e.g., BUET Analytical + Departmental Written"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Application Fee &amp; Payment
                </label>
                <input
                  value={applicationFee}
                  onChange={(e) => setApplicationFee(e.target.value)}
                  placeholder="e.g., BDT 1,000–1,500 via bKash/Nagad/Pay Order"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Age Limit &amp; District Quota
                </label>
                <input
                  value={ageLimitRule}
                  onChange={(e) => setAgeLimitRule(e.target.value)}
                  placeholder="e.g., 30 yrs (35–40 departmental) • All 64 districts"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 pt-1 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={nocRequired}
                onChange={(e) => setNocRequired(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
              />
              NOC (No Objection Certificate) mandatory for Govt/Semi-Govt/Autonomous employees
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Closing Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                District Quota Note (optional)
              </label>
              <input
                value={districtQuotaRule}
                onChange={(e) => setDistrictQuotaRule(e.target.value)}
                placeholder="e.g., Open to all 64 districts"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Application Portal URL
              </label>
              <input
                type="url"
                value={portalUrl}
                onChange={(e) => setPortalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Circular PDF / Notice URL
              </label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Private Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="BUET/IBA syllabus topics, previous questions, or pay order details..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-cyan-600 px-5 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : initial ? 'Save Changes' : 'Add Circular'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
