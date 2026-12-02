'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  DefenseEntryLevel,
  DefenseForceBranch,
  DefenseJobApplication,
  DefenseJobStatus,
} from '@/types';

interface DefenseJobModalProps {
  open: boolean;
  initial?: DefenseJobApplication | null;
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

export function DefenseJobModal({
  open,
  initial,
  shareToken,
  onClose,
  onSaved,
}: DefenseJobModalProps) {
  const [forceName, setForceName] = useState('');
  const [forceBranch, setForceBranch] = useState<DefenseForceBranch>('ARMY');
  const [postOrCourseName, setPostOrCourseName] = useState('');
  const [entryLevel, setEntryLevel] = useState<DefenseEntryLevel>('COMMISSIONED_OFFICER');

  const [heightReq, setHeightReq] = useState('');
  const [chestReq, setChestReq] = useState('');
  const [weightBmiRule, setWeightBmiRule] = useState('');
  const [eyesightAndMedical, setEyesightAndMedical] = useState('');

  const [ageBracket, setAgeBracket] = useState('');
  const [ageCutoffDate, setAgeCutoffDate] = useState('');
  const [maritalStatusRule, setMaritalStatusRule] = useState('Strictly Unmarried');
  const [citizenshipRule, setCitizenshipRule] = useState('Bangladeshi citizen by birth');
  const [educationGpaReq, setEducationGpaReq] = useState('');
  const [drivingLicenseRequired, setDrivingLicenseRequired] = useState(false);

  const [permanentDistrict, setPermanentDistrict] = useState('');
  const [reportingDateTime, setReportingDateTime] = useState('');
  const [reportingVenue, setReportingVenue] = useState('');

  const [selectionStages, setSelectionStages] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [requiredDocuments, setRequiredDocuments] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<DefenseJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setForceName(initial.forceName);
      setForceBranch(initial.forceBranch);
      setPostOrCourseName(initial.postOrCourseName);
      setEntryLevel(initial.entryLevel);
      setHeightReq(initial.heightReq ?? '');
      setChestReq(initial.chestReq ?? '');
      setWeightBmiRule(initial.weightBmiRule ?? '');
      setEyesightAndMedical(initial.eyesightAndMedical ?? '');
      setAgeBracket(initial.ageBracket ?? '');
      setAgeCutoffDate(toLocalDateInput(initial.ageCutoffDate));
      setMaritalStatusRule(initial.maritalStatusRule ?? '');
      setCitizenshipRule(initial.citizenshipRule ?? '');
      setEducationGpaReq(initial.educationGpaReq ?? '');
      setDrivingLicenseRequired(initial.drivingLicenseRequired);
      setPermanentDistrict(initial.permanentDistrict ?? '');
      setReportingDateTime(toLocalDateTimeInput(initial.reportingDateTime));
      setReportingVenue(initial.reportingVenue ?? '');
      setSelectionStages(initial.selectionStages ?? '');
      setFeeAmount(initial.feeAmount ?? '');
      setPaymentMethod(initial.paymentMethod ?? '');
      setRequiredDocuments(initial.requiredDocuments ?? '');
      setPortalUrl(initial.portalUrl ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toLocalDateTimeInput(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setForceName('');
      setForceBranch('ARMY');
      setPostOrCourseName('');
      setEntryLevel('COMMISSIONED_OFFICER');
      setHeightReq('Male 5\'4", Female 5\'2"');
      setChestReq('30" normal / 32" expanded');
      setWeightBmiRule('As per circular height-to-age BMI chart');
      setEyesightAndMedical('6/6 vision (no color blindness, flat feet, or knock knees)');
      setAgeBracket('17–21 years');
      setAgeCutoffDate('');
      setMaritalStatusRule('Strictly Unmarried');
      setCitizenshipRule('Bangladeshi citizen by birth');
      setEducationGpaReq('');
      setDrivingLicenseRequired(false);
      setPermanentDistrict('');
      setReportingDateTime('');
      setReportingVenue('');
      setSelectionStages('Preliminary Medical & Viva -> Written Exam -> 4-day ISSB -> Final Medical');
      setFeeAmount('BDT 1,000');
      setPaymentMethod('Trust Bank Mobile Money / bKash / Teletalk');
      setRequiredDocuments(
        'Original + attested academic certificates, character certificate, NID/Birth Reg, citizenship cert, 6–10 passport photos'
      );
      setPortalUrl('https://joinbangladesharmy.army.mil.bd');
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
      forceName,
      forceBranch,
      postOrCourseName,
      entryLevel,
      heightReq: heightReq.trim() || null,
      chestReq: chestReq.trim() || null,
      weightBmiRule: weightBmiRule.trim() || null,
      eyesightAndMedical: eyesightAndMedical.trim() || null,
      ageBracket: ageBracket.trim() || null,
      ageCutoffDate: ageCutoffDate ? new Date(`${ageCutoffDate}T00:00:00.000Z`).toISOString() : null,
      maritalStatusRule: maritalStatusRule.trim() || null,
      citizenshipRule: citizenshipRule.trim() || null,
      educationGpaReq: educationGpaReq.trim() || null,
      drivingLicenseRequired,
      permanentDistrict: permanentDistrict.trim() || null,
      reportingDateTime: reportingDateTime ? new Date(reportingDateTime).toISOString() : null,
      reportingVenue: reportingVenue.trim() || null,
      selectionStages: selectionStages.trim() || null,
      feeAmount: feeAmount.trim() || null,
      paymentMethod: paymentMethod.trim() || null,
      requiredDocuments: requiredDocuments.trim() || null,
      portalUrl: portalUrl.trim() || null,
      circularUrl: circularUrl.trim() || null,
      closingDate: new Date(closingDate).toISOString(),
      status,
      notes: notes.trim() || null,
    };

    try {
      const basePath = shareToken ? `/shares/public/${shareToken}/defense-jobs` : '/defense-jobs';
      if (initial) {
        await api.patch(`${basePath}/${initial.id}`, payload);
      } else {
        await api.post(basePath, payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save defense/law enforcement circular'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="def-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 id="def-modal-title" className="text-lg font-semibold text-slate-900">
            {initial ? 'Edit Defense / Law Enforcement Circular' : 'Add Defense / Law Enforcement Circular'}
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

        {/* 1. Force, Course & Physical Standards */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-rose-700">
            1. Force, Course &amp; Physical Standards
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Force / Service Name *</label>
              <input
                type="text"
                required
                value={forceName}
                onChange={(e) => setForceName(e.target.value)}
                placeholder="e.g., Bangladesh Army / Bangladesh Police / BGB"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Force Branch *</label>
              <select
                value={forceBranch}
                onChange={(e) => setForceBranch(e.target.value as DefenseForceBranch)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ARMY">Bangladesh Army</option>
                <option value="NAVY">Bangladesh Navy</option>
                <option value="AIR_FORCE">Bangladesh Air Force</option>
                <option value="BGB">Border Guard Bangladesh (BGB)</option>
                <option value="COAST_GUARD">Bangladesh Coast Guard</option>
                <option value="ANSAR_VDP">Bangladesh Ansar &amp; VDP</option>
                <option value="POLICE">Bangladesh Police</option>
                <option value="FIRE_SERVICE">Fire Service &amp; Civil Defence</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Post / Course Name *</label>
              <input
                type="text"
                required
                value={postOrCourseName}
                onChange={(e) => setPostOrCourseName(e.target.value)}
                placeholder="e.g., 96 BMA Long Course / Sub-Inspector (SI) / Sainik"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Entry Level</label>
              <select
                value={entryLevel}
                onChange={(e) => setEntryLevel(e.target.value as DefenseEntryLevel)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="COMMISSIONED_OFFICER">Commissioned Officer (BMA/BNA/BAFA)</option>
                <option value="SPECIAL_COMMISSION_DSSC">Special Commission (DSSC / AMC / Engg)</option>
                <option value="SI_SERGEANT">Police SI / Sergeant</option>
                <option value="SOLDIER_SAINIK_CONSTABLE">Soldier (Sainik) / Constable / Sepoy</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Height Requirement</label>
              <input
                type="text"
                value={heightReq}
                onChange={(e) => setHeightReq(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Chest Requirement (Normal / Expanded)</label>
              <input
                type="text"
                value={chestReq}
                onChange={(e) => setChestReq(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Weight / BMI Rule</label>
              <input
                type="text"
                value={weightBmiRule}
                onChange={(e) => setWeightBmiRule(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Eyesight &amp; Medical Fitness</label>
              <input
                type="text"
                value={eyesightAndMedical}
                onChange={(e) => setEyesightAndMedical(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </fieldset>

        {/* 2. Age, Marital Status, Education & District Reporting */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-rose-700">
            2. Age, Marital Status, Education &amp; District Reporting
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Age Bracket &amp; Cutoff Date</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={ageBracket}
                  onChange={(e) => setAgeBracket(e.target.value)}
                  placeholder="17–21 yrs"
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
            <div>
              <label className="block text-xs font-medium text-slate-700">Marital Status Rule</label>
              <input
                type="text"
                value={maritalStatusRule}
                onChange={(e) => setMaritalStatusRule(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Citizenship Rule</label>
              <input
                type="text"
                value={citizenshipRule}
                onChange={(e) => setCitizenshipRule(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Permanent District</label>
              <input
                type="text"
                value={permanentDistrict}
                onChange={(e) => setPermanentDistrict(e.target.value)}
                placeholder="e.g., Dhaka / Chattogram / Rajshahi"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Reporting Date &amp; Time</label>
              <input
                type="datetime-local"
                value={reportingDateTime}
                onChange={(e) => setReportingDateTime(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Reporting Ground / Police Line Venue</label>
              <input
                type="text"
                value={reportingVenue}
                onChange={(e) => setReportingVenue(e.target.value)}
                placeholder="e.g., Rajarbagh Police Lines / Cantonment Ground"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Education &amp; GPA Thresholds (SSC / HSC / Graduation / Appeared Rule)
              </label>
              <textarea
                rows={2}
                value={educationGpaReq}
                onChange={(e) => setEducationGpaReq(e.target.value)}
                placeholder="e.g., SSC & HSC min GPA 4.50/5.00; HSC Appeared allowed"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={drivingLicenseRequired}
              onChange={(e) => setDrivingLicenseRequired(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-rose-600"
            />
            Requires valid motorcycle driving license (Police Sergeant / Driver)
          </label>
        </fieldset>

        {/* 3. Selection Stages, Fee & Test-Day Documents */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-rose-700">
            3. Selection Stages, Fee &amp; Test-Day Documents
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Closing Date *</label>
              <input
                type="datetime-local"
                required
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Selection Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DefenseJobStatus)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NOT_APPLIED_YET">Not applied yet</option>
                <option value="APPLIED_FEE_PAID">Applied &amp; Fee Paid</option>
                <option value="PRELIMINARY_MEDICAL_OR_PET">Pre-Medical / PET</option>
                <option value="WRITTEN_EXAM">Written Exam</option>
                <option value="ISSB_OR_PSYCH_TEST">4-Day ISSB / Psych Test</option>
                <option value="FINAL_MEDICAL_AND_VERIFICATION">Final Medical &amp; Police Verification</option>
                <option value="SELECTED">Selected</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Fee &amp; Payment Method</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Official Portal URL</label>
              <input
                type="url"
                value={portalUrl}
                onChange={(e) => setPortalUrl(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Selection Stages</label>
              <input
                type="text"
                value={selectionStages}
                onChange={(e) => setSelectionStages(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Circular PDF URL</label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Mandatory Documents on Test Day</label>
            <textarea
              rows={2}
              value={requiredDocuments}
              onChange={(e) => setRequiredDocuments(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Personal Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Track physical prep (running/push-ups), ISSB green card prep..."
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
