'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { GovtApplicationMode, GovtJobApplication, GovtJobStatus } from '@/types';

interface GovtJobModalProps {
  open: boolean;
  initial?: GovtJobApplication | null;
  shareToken?: string;
  onClose: () => void;
  onSaved: () => void;
}

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const offsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

function toLocalDateInput(iso?: string | null): string {
  if (!iso) return '';
  return new Date(iso).toISOString().slice(0, 10);
}

export function GovtJobModal({ open, initial, shareToken, onClose, onSaved }: GovtJobModalProps) {
  const [ministryOrDept, setMinistryOrDept] = useState('');
  const [postName, setPostName] = useState('');
  const [grade, setGrade] = useState('');
  const [vacancies, setVacancies] = useState('');
  const [educationReq, setEducationReq] = useState('');
  const [experienceSkills, setExperienceSkills] = useState('');
  const [ageLimit, setAgeLimit] = useState('');
  const [ageCutoffDate, setAgeCutoffDate] = useState('');
  const [eligibleDistricts, setEligibleDistricts] = useState('');
  const [quotaRules, setQuotaRules] = useState('');
  const [startDate, setStartDate] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [applicationMode, setApplicationMode] = useState<GovtApplicationMode>('ONLINE_TELETALK');
  const [portalUrl, setPortalUrl] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [feePaymentDeadline, setFeePaymentDeadline] = useState('');
  const [docSpecs, setDocSpecs] = useState('');
  const [memoNumber, setMemoNumber] = useState('');
  const [circularDate, setCircularDate] = useState('');
  const [circularPdfUrl, setCircularPdfUrl] = useState('');
  const [status, setStatus] = useState<GovtJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setMinistryOrDept(initial.ministryOrDept);
      setPostName(initial.postName);
      setGrade(initial.grade ?? '');
      setVacancies(initial.vacancies ? String(initial.vacancies) : '');
      setEducationReq(initial.educationReq ?? '');
      setExperienceSkills(initial.experienceSkills ?? '');
      setAgeLimit(initial.ageLimit ?? '');
      setAgeCutoffDate(toLocalDateInput(initial.ageCutoffDate));
      setEligibleDistricts(initial.eligibleDistricts ?? '');
      setQuotaRules(initial.quotaRules ?? '');
      setStartDate(toLocalDateTimeInput(initial.startDate));
      setClosingDate(toLocalDateTimeInput(initial.closingDate));
      setApplicationMode(initial.applicationMode);
      setPortalUrl(initial.portalUrl ?? '');
      setFeeAmount(initial.feeAmount ?? '');
      setPaymentMethod(initial.paymentMethod ?? '');
      setFeePaymentDeadline(toLocalDateTimeInput(initial.feePaymentDeadline));
      setDocSpecs(initial.docSpecs ?? '');
      setMemoNumber(initial.memoNumber ?? '');
      setCircularDate(toLocalDateInput(initial.circularDate));
      setCircularPdfUrl(initial.circularPdfUrl ?? '');
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      const defaultClose = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
      setMinistryOrDept('');
      setPostName('');
      setGrade('');
      setVacancies('');
      setEducationReq('');
      setExperienceSkills('');
      setAgeLimit('');
      setAgeCutoffDate('');
      setEligibleDistricts('All Districts');
      setQuotaRules('');
      setStartDate('');
      setClosingDate(toLocalDateTimeInput(defaultClose));
      setApplicationMode('ONLINE_TELETALK');
      setPortalUrl('');
      setFeeAmount('');
      setPaymentMethod('Teletalk Prepaid SMS');
      setFeePaymentDeadline('');
      setDocSpecs('Photo: 300x300 px (max 100KB), Signature: 300x80 px (max 60KB)');
      setMemoNumber('');
      setCircularDate('');
      setCircularPdfUrl('');
      setStatus('NOT_APPLIED_YET');
      setNotes('');
    }
  }, [open, initial]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = {
      ministryOrDept,
      postName,
      grade: grade.trim() || null,
      vacancies: vacancies.trim() ? Number(vacancies) : null,
      educationReq: educationReq.trim() || null,
      experienceSkills: experienceSkills.trim() || null,
      ageLimit: ageLimit.trim() || null,
      ageCutoffDate: ageCutoffDate ? new Date(`${ageCutoffDate}T00:00:00.000Z`).toISOString() : null,
      eligibleDistricts: eligibleDistricts.trim() || null,
      quotaRules: quotaRules.trim() || null,
      startDate: startDate ? new Date(startDate).toISOString() : null,
      closingDate: new Date(closingDate).toISOString(),
      applicationMode,
      portalUrl: portalUrl.trim() || null,
      feeAmount: feeAmount.trim() || null,
      paymentMethod: paymentMethod.trim() || null,
      feePaymentDeadline: feePaymentDeadline ? new Date(feePaymentDeadline).toISOString() : null,
      docSpecs: docSpecs.trim() || null,
      memoNumber: memoNumber.trim() || null,
      circularDate: circularDate ? new Date(`${circularDate}T00:00:00.000Z`).toISOString() : null,
      circularPdfUrl: circularPdfUrl.trim() || null,
      status,
      notes: notes.trim() || null,
    };

    try {
      const basePath = shareToken ? `/shares/public/${shareToken}/govt-jobs` : '/govt-jobs';
      if (initial) {
        await api.patch(`${basePath}/${initial.id}`, payload);
      } else {
        await api.post(basePath, payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save govt job circular'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="govt-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 id="govt-modal-title" className="text-lg font-semibold text-slate-900">
            {initial ? 'Edit Govt Job Circular' : 'Add Govt Job Circular'}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Post & Eligibility Details */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
            1. Post &amp; Eligibility Details
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Ministry / Department *</label>
              <input
                type="text"
                required
                value={ministryOrDept}
                onChange={(e) => setMinistryOrDept(e.target.value)}
                placeholder="e.g., Bangladesh Public Service Commission (BPSC)"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Post Name (পদের নাম) *</label>
              <input
                type="text"
                required
                value={postName}
                onChange={(e) => setPostName(e.target.value)}
                placeholder="e.g., Assistant Programmer"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Pay Scale Grade (গ্রেড)</label>
              <input
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="e.g., Grade 9 / Grade 13"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Vacancies (পদ সংখ্যা)</label>
              <input
                type="number"
                min={1}
                value={vacancies}
                onChange={(e) => setVacancies(e.target.value)}
                placeholder="e.g., 25"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Age Limit (বয়সসীমা)</label>
              <input
                type="text"
                value={ageLimit}
                onChange={(e) => setAgeLimit(e.target.value)}
                placeholder="e.g., 18-30 years (32 for quota)"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Age Calculation Cutoff Date</label>
              <input
                type="date"
                value={ageCutoffDate}
                onChange={(e) => setAgeCutoffDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Educational Qualification (শিক্ষাগত যোগ্যতা)
              </label>
              <textarea
                rows={2}
                value={educationReq}
                onChange={(e) => setEducationReq(e.target.value)}
                placeholder="Required degree, subject, min GPA/CGPA, appeared allowed..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Experience &amp; Skills (অভিজ্ঞতা ও দক্ষতা)
              </label>
              <textarea
                rows={2}
                value={experienceSkills}
                onChange={(e) => setExperienceSkills(e.target.value)}
                placeholder="Years of experience, computer literacy, typing speed (WPM)..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </fieldset>

        {/* 2. Regional & Quota Restrictions */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
            2. Regional &amp; Quota Restrictions
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Eligible Districts (আবেদনযোগ্য জেলা)
              </label>
              <input
                type="text"
                value={eligibleDistricts}
                onChange={(e) => setEligibleDistricts(e.target.value)}
                placeholder="e.g., All Districts or Dhaka, Gazipur..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Quota Rules (কোটা)</label>
              <input
                type="text"
                value={quotaRules}
                onChange={(e) => setQuotaRules(e.target.value)}
                placeholder="e.g., Orphan/Physically challenged all districts..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </fieldset>

        {/* 3. Application Process, Fee & Deadlines */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
            3. Application Process, Fee &amp; Deadlines
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as GovtJobStatus)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NOT_APPLIED_YET">Not applied yet</option>
                <option value="APPLIED_FEE_PENDING">Applied (Fee Pending)</option>
                <option value="APPLIED_PAID">Applied &amp; Paid</option>
                <option value="ADMIT_CARD_READY">Admit Card Ready</option>
                <option value="WRITTEN_EXAM">Written Exam</option>
                <option value="VIVA_SCHEDULED">Viva Scheduled</option>
                <option value="SELECTED">Selected</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Start Date &amp; Time</label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Closing Date &amp; Time *</label>
              <input
                type="datetime-local"
                required
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Mode</label>
              <select
                value={applicationMode}
                onChange={(e) => setApplicationMode(e.target.value as GovtApplicationMode)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ONLINE_TELETALK">Online (Teletalk Portal)</option>
                <option value="ONLINE_GOV_PORTAL">Online (.gov.bd Portal)</option>
                <option value="OFFLINE_POST">Offline (Post / Courier)</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Application Portal URL (.gov.bd / .teletalk.com.bd)
              </label>
              <input
                type="url"
                value={portalUrl}
                onChange={(e) => setPortalUrl(e.target.value)}
                placeholder="https://bpsc.teletalk.com.bd"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Fee</label>
              <input
                type="text"
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                placeholder="e.g., 223 BDT / 500 BDT / Free"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Payment Method</label>
              <input
                type="text"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="e.g., Teletalk Prepaid SMS / Treasury Chalan"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Fee Payment Deadline (e.g., +72h)
              </label>
              <input
                type="datetime-local"
                value={feePaymentDeadline}
                onChange={(e) => setFeePaymentDeadline(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Photo, Signature &amp; Document Specs
              </label>
              <input
                type="text"
                value={docSpecs}
                onChange={(e) => setDocSpecs(e.target.value)}
                placeholder="Photo 300x300 px, Sign 300x80 px, attested viva copies..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </fieldset>

        {/* 4. Authenticity & Notes */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
            4. Authenticity Markers &amp; Notes
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Memo Number (স্মারক নং)</label>
              <input
                type="text"
                value={memoNumber}
                onChange={(e) => setMemoNumber(e.target.value)}
                placeholder="e.g., 80.00.0000.101.11..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Circular Date</label>
              <input
                type="date"
                value={circularDate}
                onChange={(e) => setCircularDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Official Circular PDF URL</label>
              <input
                type="url"
                value={circularPdfUrl}
                onChange={(e) => setCircularPdfUrl(e.target.value)}
                placeholder="https://example.gov.bd/circular.pdf"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Private Notes (User ID / Password / Roll No.)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Teletalk User ID, fee payment status, exam center..."
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </fieldset>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : initial ? 'Save Changes' : 'Save Govt Circular'}
          </button>
        </div>
      </form>
    </div>
  );
}
