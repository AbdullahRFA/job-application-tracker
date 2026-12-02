'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { BankCareerTrack, BankCategory, BankJobApplication, BankJobStatus } from '@/types';

interface BankJobModalProps {
  open: boolean;
  initial?: BankJobApplication | null;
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

export function BankJobModal({
  open,
  initial,
  shareToken,
  onClose,
  onSaved,
}: BankJobModalProps) {
  const [bankName, setBankName] = useState('');
  const [bankCategory, setBankCategory] = useState<BankCategory>('GOVT_BSC');
  const [postName, setPostName] = useState('');
  const [careerTrack, setCareerTrack] = useState<BankCareerTrack>('OFFICER_GENERAL');
  const [isPermanent, setIsPermanent] = useState(true);
  const [salaryOrGrade, setSalaryOrGrade] = useState('');
  const [postingScope, setPostingScope] = useState('Anywhere in Bangladesh');

  const [minDegreeAndSubject, setMinDegreeAndSubject] = useState('');
  const [minCgpaRules, setMinCgpaRules] = useState('');
  const [thirdDivisionBan, setThirdDivisionBan] = useState(true);
  const [resultCutoffDate, setResultCutoffDate] = useState('');

  const [ageLimit, setAgeLimit] = useState('');
  const [ageCutoffDate, setAgeCutoffDate] = useState('');
  const [serviceBondDetails, setServiceBondDetails] = useState('');

  const [portalUrl, setPortalUrl] = useState('');
  const [bbJobId, setBbJobId] = useState('');
  const [bbCvIdRequired, setBbCvIdRequired] = useState(true);
  const [feeAmount, setFeeAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [admitCardWindow, setAdmitCardWindow] = useState('');
  const [cleanCibRequired, setCleanCibRequired] = useState(true);
  const [extraRequirements, setExtraRequirements] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<BankJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setBankName(initial.bankName);
      setBankCategory(initial.bankCategory);
      setPostName(initial.postName);
      setCareerTrack(initial.careerTrack);
      setIsPermanent(initial.isPermanent);
      setSalaryOrGrade(initial.salaryOrGrade ?? '');
      setPostingScope(initial.postingScope ?? '');
      setMinDegreeAndSubject(initial.minDegreeAndSubject ?? '');
      setMinCgpaRules(initial.minCgpaRules ?? '');
      setThirdDivisionBan(initial.thirdDivisionBan);
      setResultCutoffDate(toLocalDateInput(initial.resultCutoffDate));
      setAgeLimit(initial.ageLimit ?? '');
      setAgeCutoffDate(toLocalDateInput(initial.ageCutoffDate));
      setServiceBondDetails(initial.serviceBondDetails ?? '');
      setPortalUrl(initial.portalUrl ?? '');
      setBbJobId(initial.bbJobId ?? '');
      setBbCvIdRequired(initial.bbCvIdRequired);
      setFeeAmount(initial.feeAmount ?? '');
      setPaymentMethod(initial.paymentMethod ?? '');
      setAdmitCardWindow(initial.admitCardWindow ?? '');
      setCleanCibRequired(initial.cleanCibRequired);
      setExtraRequirements(initial.extraRequirements ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toLocalDateTimeInput(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setBankName('');
      setBankCategory('GOVT_BSC');
      setPostName('');
      setCareerTrack('OFFICER_GENERAL');
      setIsPermanent(true);
      setSalaryOrGrade('');
      setPostingScope('Anywhere in Bangladesh');
      setMinDegreeAndSubject('');
      setMinCgpaRules('');
      setThirdDivisionBan(true);
      setResultCutoffDate('');
      setAgeLimit('Max 30 years (32 for FF/PH quota)');
      setAgeCutoffDate('');
      setServiceBondDetails('');
      setPortalUrl('https://erecruitment.bb.org.bd');
      setBbJobId('');
      setBbCvIdRequired(true);
      setFeeAmount('BDT 200');
      setPaymentMethod('Rocket / Nagad / bKash');
      setAdmitCardWindow('');
      setCleanCibRequired(true);
      setExtraRequirements('');
      setCircularUrl('');
      setClosingDate('');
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
      bankName,
      bankCategory,
      postName,
      careerTrack,
      isPermanent,
      salaryOrGrade: salaryOrGrade.trim() || null,
      postingScope: postingScope.trim() || null,
      minDegreeAndSubject: minDegreeAndSubject.trim() || null,
      minCgpaRules: minCgpaRules.trim() || null,
      thirdDivisionBan,
      resultCutoffDate: resultCutoffDate ? new Date(`${resultCutoffDate}T00:00:00.000Z`).toISOString() : null,
      ageLimit: ageLimit.trim() || null,
      ageCutoffDate: ageCutoffDate ? new Date(`${ageCutoffDate}T00:00:00.000Z`).toISOString() : null,
      serviceBondDetails: serviceBondDetails.trim() || null,
      portalUrl: portalUrl.trim() || null,
      bbJobId: bbJobId.trim() || null,
      bbCvIdRequired,
      feeAmount: feeAmount.trim() || null,
      paymentMethod: paymentMethod.trim() || null,
      admitCardWindow: admitCardWindow.trim() || null,
      cleanCibRequired,
      extraRequirements: extraRequirements.trim() || null,
      circularUrl: circularUrl.trim() || null,
      closingDate: new Date(closingDate).toISOString(),
      status,
      notes: notes.trim() || null,
    };

    try {
      const basePath = shareToken ? `/shares/public/${shareToken}/bank-jobs` : '/bank-jobs';
      if (initial) {
        await api.patch(`${basePath}/${initial.id}`, payload);
      } else {
        await api.post(basePath, payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save bank job circular'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bank-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 id="bank-modal-title" className="text-lg font-semibold text-slate-900">
            {initial ? 'Edit Bank Job Circular' : 'Add Bank Job Circular'}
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

        {/* 1. Bank, Category & Career Track */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-amber-700">
            1. Bank &amp; Career Track
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Bank Name *</label>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g., Sonali Bank (BSC Combined) / BRAC Bank / IBBL"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Bank Category *</label>
              <select
                value={bankCategory}
                onChange={(e) => setBankCategory(e.target.value as BankCategory)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="GOVT_BSC">Govt / State-Owned (BB BSC)</option>
                <option value="PRIVATE_COMMERCIAL">Private Commercial Bank</option>
                <option value="ISLAMIC">Islamic Bank</option>
                <option value="FOREIGN">Foreign Bank</option>
                <option value="SPECIALIZED_GOVT">Specialized Govt Bank (BKB/RAKUB)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Post Name *</label>
              <input
                type="text"
                required
                value={postName}
                onChange={(e) => setPostName(e.target.value)}
                placeholder="e.g., Senior Officer / MTO / Probationary Officer / TAO (Cash)"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Career Track</label>
              <select
                value={careerTrack}
                onChange={(e) => setCareerTrack(e.target.value as BankCareerTrack)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="MTO_PO">MTO / Probationary Officer (Fast-Track)</option>
                <option value="OFFICER_GENERAL">Officer / TAO / Junior Officer (General)</option>
                <option value="CASH_TRACK">Cash Officer / TAO (Cash Track)</option>
                <option value="IT_SPECIALIZED">IT / Engineering / Law / Specialized</option>
                <option value="SALES_AGENT_SME">Direct Sales / Agent Banking / SME Field</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Salary / Pay Scale Grade</label>
              <input
                type="text"
                value={salaryOrGrade}
                onChange={(e) => setSalaryOrGrade(e.target.value)}
                placeholder="e.g., Grade-9 (22,000–53,060) or BDT 65,000 (MTO)"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Place of Posting</label>
              <input
                type="text"
                value={postingScope}
                onChange={(e) => setPostingScope(e.target.value)}
                placeholder="e.g., Anywhere in Bangladesh"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isPermanent}
              onChange={(e) => setIsPermanent(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-amber-600"
            />
            Permanent Core Banking Position (uncheck if Contractual / Target-Based)
          </label>
        </fieldset>

        {/* 2. Academic Criteria, Age & Service Bond */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-amber-700">
            2. Academic Criteria, Age &amp; Service Bond
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Minimum Degree &amp; Subject Requirements
              </label>
              <textarea
                rows={2}
                value={minDegreeAndSubject}
                onChange={(e) => setMinDegreeAndSubject(e.target.value)}
                placeholder="e.g., 4-yr Bachelor/Master in BBA/MBA/Econ/CSE from UGC-approved university"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                CGPA / GPA Rules (SSC, HSC, Honours, Master&apos;s)
              </label>
              <textarea
                rows={2}
                value={minCgpaRules}
                onChange={(e) => setMinCgpaRules(e.target.value)}
                placeholder="e.g., Min 2 first divisions; CGPA >= 3.00/4.00; no 3rd division"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Result Publication Cutoff Date</label>
              <input
                type="date"
                value={resultCutoffDate}
                onChange={(e) => setResultCutoffDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Age Limit &amp; Cutoff Date</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={ageLimit}
                  onChange={(e) => setAgeLimit(e.target.value)}
                  placeholder="Max 30 yrs"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={ageCutoffDate}
                  onChange={(e) => setAgeCutoffDate(e.target.value)}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Service / Surety Bond Details</label>
            <input
              type="text"
              value={serviceBondDetails}
              onChange={(e) => setServiceBondDetails(e.target.value)}
              placeholder="e.g., 2–3 year non-judicial stamp bond or BDT 2 lakh penalty if resigning early"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={thirdDivisionBan}
              onChange={(e) => setThirdDivisionBan(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-amber-600"
            />
            Enforces &ldquo;No Third Division / Class&rdquo; rule at any academic level
          </label>
        </fieldset>

        {/* 3. Portal, BB CV ID, Fee & Post-Submission Checks */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-amber-700">
            3. Portal, BB CV ID, Fee &amp; CIB Checks
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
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
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BankJobStatus)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NOT_APPLIED_YET">Not applied yet</option>
                <option value="APPLIED_FEE_PENDING">Applied (Fee Pending)</option>
                <option value="APPLIED_COMPLETE">Applied (Complete)</option>
                <option value="ADMIT_CARD_OPEN">Admit Card Window Open</option>
                <option value="WRITTEN_MCQ_SCHEDULED">MCQ / Written Scheduled</option>
                <option value="VIVA_SCHEDULED">Viva Scheduled</option>
                <option value="SELECTED">Selected</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Portal URL</label>
              <input
                type="url"
                value={portalUrl}
                onChange={(e) => setPortalUrl(e.target.value)}
                placeholder="https://erecruitment.bb.org.bd or bank career URL"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">BB Job ID / Tracking Number</label>
              <input
                type="text"
                value={bbJobId}
                onChange={(e) => setBbJobId(e.target.value)}
                placeholder="e.g., Job ID 10198 / Tracking #..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Fee &amp; Method</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  placeholder="BDT 200 or Free"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  placeholder="Rocket/Nagad/bKash"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Admit Card Download Window</label>
              <input
                type="text"
                value={admitCardWindow}
                onChange={(e) => setAdmitCardWindow(e.target.value)}
                placeholder="e.g., 5–10 day window on BB website"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Circular PDF / Notice URL</label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://erecruitment.bb.org.bd/..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={bbCvIdRequired}
                onChange={(e) => setBbCvIdRequired(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-amber-600"
              />
              Requires Bangladesh Bank CV Identification Number (update before applying!)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={cleanCibRequired}
                onChange={(e) => setCleanCibRequired(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-amber-600"
              />
              Clean CIB &amp; Police Verification Required
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Extra Requirements (Shariah Banking, English Fluency, Excel, Specific University List)
            </label>
            <textarea
              rows={2}
              value={extraRequirements}
              onChange={(e) => setExtraRequirements(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Personal Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Track BB CV ID verification, payment txn ID, MCQ prep..."
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </fieldset>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : initial ? 'Update Circular' : 'Save Circular'}
          </button>
        </div>
      </form>
    </div>
  );
}
