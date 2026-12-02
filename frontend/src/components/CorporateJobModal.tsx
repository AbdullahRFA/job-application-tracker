'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  CorporateCompanyType,
  CorporateJobApplication,
  CorporateJobStatus,
  CorporateRoleTrack,
} from '@/types';

interface CorporateJobModalProps {
  open: boolean;
  initial?: CorporateJobApplication | null;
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

export function CorporateJobModal({
  open,
  initial,
  shareToken,
  onClose,
  onSaved,
}: CorporateJobModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [companyType, setCompanyType] = useState<CorporateCompanyType>('MNC');
  const [postName, setPostName] = useState('');
  const [roleTrack, setRoleTrack] = useState<CorporateRoleTrack>('FUNCTIONAL_EXECUTIVE');
  const [directEmployer, setDirectEmployer] = useState('');
  const [isThirdPartyPayroll, setIsThirdPartyPayroll] = useState(false);

  const [businessUnitSbu, setBusinessUnitSbu] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [workweekSchedule, setWorkweekSchedule] = useState('');

  const [degreeAndCgpaReq, setDegreeAndCgpaReq] = useState('');
  const [technicalTools, setTechnicalTools] = useState('');
  const [ageAndExpWindow, setAgeAndExpWindow] = useState('');

  const [salaryPackage, setSalaryPackage] = useState('');
  const [benefitsSummary, setBenefitsSummary] = useState('');
  const [salesKpisAndProbation, setSalesKpisAndProbation] = useState('');
  const [serviceBondOrNotice, setServiceBondOrNotice] = useState('');

  const [atsPortalType, setAtsPortalType] = useState('');
  const [assessmentStages, setAssessmentStages] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<CorporateJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setCompanyName(initial.companyName);
      setCompanyType(initial.companyType);
      setPostName(initial.postName);
      setRoleTrack(initial.roleTrack);
      setDirectEmployer(initial.directEmployer ?? '');
      setIsThirdPartyPayroll(initial.isThirdPartyPayroll);
      setBusinessUnitSbu(initial.businessUnitSbu ?? '');
      setWorkLocation(initial.workLocation ?? '');
      setWorkweekSchedule(initial.workweekSchedule ?? '');
      setDegreeAndCgpaReq(initial.degreeAndCgpaReq ?? '');
      setTechnicalTools(initial.technicalTools ?? '');
      setAgeAndExpWindow(initial.ageAndExpWindow ?? '');
      setSalaryPackage(initial.salaryPackage ?? '');
      setBenefitsSummary(initial.benefitsSummary ?? '');
      setSalesKpisAndProbation(initial.salesKpisAndProbation ?? '');
      setServiceBondOrNotice(initial.serviceBondOrNotice ?? '');
      setAtsPortalType(initial.atsPortalType ?? '');
      setAssessmentStages(initial.assessmentStages ?? '');
      setPortalUrl(initial.portalUrl ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toLocalDateTimeInput(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setCompanyName('');
      setCompanyType('MNC');
      setPostName('');
      setRoleTrack('FUNCTIONAL_EXECUTIVE');
      setDirectEmployer('');
      setIsThirdPartyPayroll(false);
      setBusinessUnitSbu('');
      setWorkLocation('');
      setWorkweekSchedule('5-day (Sun–Thu)');
      setDegreeAndCgpaReq('');
      setTechnicalTools('');
      setAgeAndExpWindow('');
      setSalaryPackage('Negotiable / Attractive Package');
      setBenefitsSummary('');
      setSalesKpisAndProbation('');
      setServiceBondOrNotice('');
      setAtsPortalType('');
      setAssessmentStages('');
      setPortalUrl('');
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
      companyName,
      companyType,
      postName,
      roleTrack,
      directEmployer: directEmployer.trim() || null,
      isThirdPartyPayroll,
      businessUnitSbu: businessUnitSbu.trim() || null,
      workLocation: workLocation.trim() || null,
      workweekSchedule: workweekSchedule.trim() || null,
      degreeAndCgpaReq: degreeAndCgpaReq.trim() || null,
      technicalTools: technicalTools.trim() || null,
      ageAndExpWindow: ageAndExpWindow.trim() || null,
      salaryPackage: salaryPackage.trim() || null,
      benefitsSummary: benefitsSummary.trim() || null,
      salesKpisAndProbation: salesKpisAndProbation.trim() || null,
      serviceBondOrNotice: serviceBondOrNotice.trim() || null,
      atsPortalType: atsPortalType.trim() || null,
      assessmentStages: assessmentStages.trim() || null,
      portalUrl: portalUrl.trim() || null,
      circularUrl: circularUrl.trim() || null,
      closingDate: new Date(closingDate).toISOString(),
      status,
      notes: notes.trim() || null,
    };

    try {
      const basePath = shareToken ? `/shares/public/${shareToken}/corporate-jobs` : '/corporate-jobs';
      if (initial) {
        await api.patch(`${basePath}/${initial.id}`, payload);
      } else {
        await api.post(basePath, payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save corporate/MNC job circular'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="corp-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 id="corp-modal-title" className="text-lg font-semibold text-slate-900">
            {initial ? 'Edit Corporate / FMCG / MNC Circular' : 'Add Corporate / FMCG / MNC Circular'}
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

        {/* 1. Role Track, Business Unit & Location */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-sky-700">
            1. Role Track, Business Unit &amp; Mobility
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Company Name *</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Unilever BD / BAT / Square / PRAN-RFL / Marico"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Company Type *</label>
              <select
                value={companyType}
                onChange={(e) => setCompanyType(e.target.value as CorporateCompanyType)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="MNC">Multinational Company (MNC)</option>
                <option value="LOCAL_CONGLOMERATE">Local Corporate / Conglomerate</option>
                <option value="FMCG">FMCG</option>
                <option value="THIRD_PARTY_AGENCY">Third-Party HR Agency</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Post / Program Name *</label>
              <input
                type="text"
                required
                value={postName}
                onChange={(e) => setPostName(e.target.value)}
                placeholder="e.g., UFLP MT / Territory Sales Officer (TSO) / Brand Executive"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Role Track</label>
              <select
                value={roleTrack}
                onChange={(e) => setRoleTrack(e.target.value as CorporateRoleTrack)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="MANAGEMENT_TRAINEE">Management Trainee (MT / Leadership)</option>
                <option value="TERRITORY_SALES_TSO">Territory Sales (TSO / ASE / Modern Trade)</option>
                <option value="FUNCTIONAL_EXECUTIVE">Functional Executive (SCM / Brand / HR / Fin)</option>
                <option value="FACTORY_SUPPLY_CHAIN">Factory / Plant / Supply Chain Ops</option>
                <option value="THIRD_PARTY_PAYROLL">Third-Party / Contractual Payroll</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Division / SBU</label>
              <input
                type="text"
                value={businessUnitSbu}
                onChange={(e) => setBusinessUnitSbu(e.target.value)}
                placeholder="e.g., Pharmaceuticals / Consumer Goods / Electronics"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Work Location &amp; Transferability</label>
              <input
                type="text"
                value={workLocation}
                onChange={(e) => setWorkLocation(e.target.value)}
                placeholder="e.g., Gulshan HQ / Savar Factory / Anywhere in BD"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Direct Employer (if Agency)</label>
              <input
                type="text"
                value={directEmployer}
                onChange={(e) => setDirectEmployer(e.target.value)}
                placeholder="e.g., Own Payroll or Enroute / Grow n Excel"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Workweek Schedule</label>
              <input
                type="text"
                value={workweekSchedule}
                onChange={(e) => setWorkweekSchedule(e.target.value)}
                placeholder="e.g., 5-day (Sun–Thu, Hybrid) or 6-day (Sat–Thu)"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isThirdPartyPayroll}
              onChange={(e) => setIsThirdPartyPayroll(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600"
            />
            Third-party / agency contractual payroll (not direct permanent company payroll)
          </label>
        </fieldset>

        {/* 2. Academic Filters, Compensation & KPIs */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-sky-700">
            2. Academic Filters, Compensation &amp; KPIs
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Degree, CGPA &amp; Extracurriculars</label>
              <textarea
                rows={2}
                value={degreeAndCgpaReq}
                onChange={(e) => setDegreeAndCgpaReq(e.target.value)}
                placeholder="e.g., BBA/MBA or B.Sc Engg; CGPA 3.30+/4.00; case competitions"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Technical &amp; Software Tools</label>
              <textarea
                rows={2}
                value={technicalTools}
                onChange={(e) => setTechnicalTools(e.target.value)}
                placeholder="e.g., Advanced Excel (Pivot/XLOOKUP), Power BI, SAP/Oracle"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Age &amp; Experience Window</label>
              <input
                type="text"
                value={ageAndExpWindow}
                onChange={(e) => setAgeAndExpWindow(e.target.value)}
                placeholder="e.g., 0–1 yr exp (MT) or Max age 30 yrs"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Salary Package</label>
              <input
                type="text"
                value={salaryPackage}
                onChange={(e) => setSalaryPackage(e.target.value)}
                placeholder="e.g., Negotiable / BDT 75,000 + Sales Incentive"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Benefits Summary</label>
              <input
                type="text"
                value={benefitsSummary}
                onChange={(e) => setBenefitsSummary(e.target.value)}
                placeholder="e.g., Festival Bonus, PF, Gratuity, Insurance, TA/DA"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Service Bond / Notice Period</label>
              <input
                type="text"
                value={serviceBondOrNotice}
                onChange={(e) => setServiceBondOrNotice(e.target.value)}
                placeholder="e.g., 1–2 yr bond for overseas training"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Sales KPIs &amp; Probation Terms</label>
              <input
                type="text"
                value={salesKpisAndProbation}
                onChange={(e) => setSalesKpisAndProbation(e.target.value)}
                placeholder="e.g., 6-month probation tied to monthly secondary sales targets"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </fieldset>

        {/* 3. ATS Portal & Multi-Stage Assessments */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-sky-700">
            3. ATS Portal &amp; Assessment Stages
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
                onChange={(e) => setStatus(e.target.value as CorporateJobStatus)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NOT_APPLIED_YET">Not applied yet</option>
                <option value="APPLIED_ATS_SUBMITTED">Applied (ATS Submitted)</option>
                <option value="APTITUDE_OR_GAMIFIED_TEST">Aptitude / Gamified Test</option>
                <option value="VIDEO_INTERVIEW">Video Interview</option>
                <option value="ASSESSMENT_CENTER_CASE">Assessment Center / Case Study</option>
                <option value="PANEL_INTERVIEW">Panel / CBI Interview</option>
                <option value="OFFER_RECEIVED">Offer Received</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">ATS / Portal Channel</label>
              <input
                type="text"
                value={atsPortalType}
                onChange={(e) => setAtsPortalType(e.target.value)}
                placeholder="e.g., Workday / Taleo / SuccessFactors / Bdjobs / LinkedIn"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Portal URL</label>
              <input
                type="url"
                value={portalUrl}
                onChange={(e) => setPortalUrl(e.target.value)}
                placeholder="https://careers.unilever.com/..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Multi-Stage Assessment Pipeline</label>
              <input
                type="text"
                value={assessmentStages}
                onChange={(e) => setAssessmentStages(e.target.value)}
                placeholder="e.g., 1. Online Aptitude -> 2. Video Interview -> 3. Assessment Center -> 4. Panel"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Circular / JD URL</label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://www.linkedin.com/jobs/..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Personal Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Track ATS keywords, case study prep, or HR contact..."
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
