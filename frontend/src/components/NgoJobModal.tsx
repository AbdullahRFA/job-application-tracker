'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { NgoContractType, NgoJobApplication, NgoJobStatus, NgoOrgType } from '@/types';

interface NgoJobModalProps {
  open: boolean;
  initial?: NgoJobApplication | null;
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

export function NgoJobModal({
  open,
  initial,
  shareToken,
  onClose,
  onSaved,
}: NgoJobModalProps) {
  const [organizationName, setOrganizationName] = useState('');
  const [orgType, setOrgType] = useState<NgoOrgType>('INGO');
  const [postName, setPostName] = useState('');
  const [contractType, setContractType] = useState<NgoContractType>('FIXED_TERM_PROJECT');
  const [contractDuration, setContractDuration] = useState('');
  const [renewableOnFunding, setRenewableOnFunding] = useState(true);
  const [projectName, setProjectName] = useState('');
  const [donorName, setDonorName] = useState('');

  const [dutyStation, setDutyStation] = useState('');
  const [travelPercentage, setTravelPercentage] = useState('');
  const [motorcycleLicenseRequired, setMotorcycleLicenseRequired] = useState(false);

  const [thematicArea, setThematicArea] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [languageAndDialect, setLanguageAndDialect] = useState('');
  const [digitalTools, setDigitalTools] = useState('');

  const [salaryOrBand, setSalaryOrBand] = useState('');
  const [benefitsSummary, setBenefitsSummary] = useState('');
  const [nationalityRule, setNationalityRule] = useState('National Staff (Bangladeshi citizens)');

  const [isRollingBasis, setIsRollingBasis] = useState(false);
  const [applicationFormat, setApplicationFormat] = useState('');
  const [safeguardingPseahRequired, setSafeguardingPseahRequired] = useState(true);
  const [diversityNote, setDiversityNote] = useState('');
  const [ageLimit, setAgeLimit] = useState('');
  const [portalOrEmail, setPortalOrEmail] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<NgoJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setOrganizationName(initial.organizationName);
      setOrgType(initial.orgType);
      setPostName(initial.postName);
      setContractType(initial.contractType);
      setContractDuration(initial.contractDuration ?? '');
      setRenewableOnFunding(initial.renewableOnFunding);
      setProjectName(initial.projectName ?? '');
      setDonorName(initial.donorName ?? '');
      setDutyStation(initial.dutyStation ?? '');
      setTravelPercentage(initial.travelPercentage ?? '');
      setMotorcycleLicenseRequired(initial.motorcycleLicenseRequired);
      setThematicArea(initial.thematicArea ?? '');
      setExperienceYears(initial.experienceYears ?? '');
      setLanguageAndDialect(initial.languageAndDialect ?? '');
      setDigitalTools(initial.digitalTools ?? '');
      setSalaryOrBand(initial.salaryOrBand ?? '');
      setBenefitsSummary(initial.benefitsSummary ?? '');
      setNationalityRule(initial.nationalityRule ?? '');
      setIsRollingBasis(initial.isRollingBasis);
      setApplicationFormat(initial.applicationFormat ?? '');
      setSafeguardingPseahRequired(initial.safeguardingPseahRequired);
      setDiversityNote(initial.diversityNote ?? '');
      setAgeLimit(initial.ageLimit ?? '');
      setPortalOrEmail(initial.portalOrEmail ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toLocalDateTimeInput(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setOrganizationName('');
      setOrgType('INGO');
      setPostName('');
      setContractType('FIXED_TERM_PROJECT');
      setContractDuration('');
      setRenewableOnFunding(true);
      setProjectName('');
      setDonorName('');
      setDutyStation('');
      setTravelPercentage('');
      setMotorcycleLicenseRequired(false);
      setThematicArea('');
      setExperienceYears('');
      setLanguageAndDialect('');
      setDigitalTools('');
      setSalaryOrBand('');
      setBenefitsSummary('');
      setNationalityRule('National Staff (Bangladeshi citizens)');
      setIsRollingBasis(false);
      setApplicationFormat('');
      setSafeguardingPseahRequired(true);
      setDiversityNote('');
      setAgeLimit('');
      setPortalOrEmail('');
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
      organizationName,
      orgType,
      postName,
      contractType,
      contractDuration: contractDuration.trim() || null,
      renewableOnFunding,
      projectName: projectName.trim() || null,
      donorName: donorName.trim() || null,
      dutyStation: dutyStation.trim() || null,
      travelPercentage: travelPercentage.trim() || null,
      motorcycleLicenseRequired,
      thematicArea: thematicArea.trim() || null,
      experienceYears: experienceYears.trim() || null,
      languageAndDialect: languageAndDialect.trim() || null,
      digitalTools: digitalTools.trim() || null,
      salaryOrBand: salaryOrBand.trim() || null,
      benefitsSummary: benefitsSummary.trim() || null,
      nationalityRule: nationalityRule.trim() || null,
      isRollingBasis,
      applicationFormat: applicationFormat.trim() || null,
      safeguardingPseahRequired,
      diversityNote: diversityNote.trim() || null,
      ageLimit: ageLimit.trim() || null,
      portalOrEmail: portalOrEmail.trim() || null,
      circularUrl: circularUrl.trim() || null,
      closingDate: new Date(closingDate).toISOString(),
      status,
      notes: notes.trim() || null,
    };

    try {
      const basePath = shareToken ? `/shares/public/${shareToken}/ngo-jobs` : '/ngo-jobs';
      if (initial) {
        await api.patch(`${basePath}/${initial.id}`, payload);
      } else {
        await api.post(basePath, payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save NGO/INGO job circular'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ngo-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 id="ngo-modal-title" className="text-lg font-semibold text-slate-900">
            {initial ? 'Edit NGO / INGO / UN Job Circular' : 'Add NGO / INGO / UN Job Circular'}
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

        {/* 1. Contract & Project Details */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-700">
            1. Contract &amp; Project Details
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Organization Name *</label>
              <input
                type="text"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g., BRAC / Save the Children / UNDP / CARE"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Organization Type *</label>
              <select
                value={orgType}
                onChange={(e) => setOrgType(e.target.value as NgoOrgType)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="INGO">International NGO (INGO)</option>
                <option value="LOCAL_NGO">Local / National NGO</option>
                <option value="UN_AGENCY">UN Agency</option>
                <option value="DONOR_AGENCY">Donor / Development Partner</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Post Name *</label>
              <input
                type="text"
                required
                value={postName}
                onChange={(e) => setPostName(e.target.value)}
                placeholder="e.g., MEAL Officer / Project Coordinator / Field Facilitator"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Contract Type</label>
              <select
                value={contractType}
                onChange={(e) => setContractType(e.target.value as NgoContractType)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="FIXED_TERM_PROJECT">Fixed-Term / Project-Based</option>
                <option value="CORE_REGULAR">Core / Regular</option>
                <option value="EMERGENCY_RESPONSE">Emergency Humanitarian Response</option>
                <option value="CONSULTANCY">Consultancy</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Contract Duration</label>
              <input
                type="text"
                value={contractDuration}
                onChange={(e) => setContractDuration(e.target.value)}
                placeholder="e.g., 12 months / 2 years"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Donor Name</label>
              <input
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="e.g., USAID, EU, FCDO, World Bank, UNHCR, UNICEF"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Project / Program Name</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., Rohingya Humanitarian Response / Climate Resilience Program"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={renewableOnFunding}
              onChange={(e) => setRenewableOnFunding(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            Renewable subject to funding availability &amp; satisfactory performance
          </label>
        </fieldset>

        {/* 2. Duty Station, Thematic Skills & Compensation */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-700">
            2. Duty Station, Thematic Skills &amp; Compensation
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Duty Station (Base Location)</label>
              <input
                type="text"
                value={dutyStation}
                onChange={(e) => setDutyStation(e.target.value)}
                placeholder="e.g., Dhaka Country Office / Ukhiya, Cox’s Bazar"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Field Travel Percentage</label>
              <input
                type="text"
                value={travelPercentage}
                onChange={(e) => setTravelPercentage(e.target.value)}
                placeholder="e.g., 30%–50% field travel"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Thematic Area</label>
              <input
                type="text"
                value={thematicArea}
                onChange={(e) => setThematicArea(e.target.value)}
                placeholder="e.g., WASH, FSL, GBV, Child Protection, MEAL"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Relevant Experience (Years)</label>
              <input
                type="text"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                placeholder="e.g., 3+ years in development/humanitarian sector"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Digital &amp; Data Tools</label>
              <input
                type="text"
                value={digitalTools}
                onChange={(e) => setDigitalTools(e.target.value)}
                placeholder="e.g., KoboToolbox, ODK, SPSS, Power BI, GIS"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Language &amp; Local Dialect</label>
              <input
                type="text"
                value={languageAndDialect}
                onChange={(e) => setLanguageAndDialect(e.target.value)}
                placeholder="e.g., Fluent English + Chittagonian / Rohingya / Sylheti"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Salary / Job Band (NOA/NOB/G5/Band)</label>
              <input
                type="text"
                value={salaryOrBand}
                onChange={(e) => setSalaryOrBand(e.target.value)}
                placeholder="e.g., BDT 85,000/mo or UN NOA / Band D"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Nationality / Work Permit Rule</label>
              <input
                type="text"
                value={nationalityRule}
                onChange={(e) => setNationalityRule(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Benefits Summary</label>
              <input
                type="text"
                value={benefitsSummary}
                onChange={(e) => setBenefitsSummary(e.target.value)}
                placeholder="e.g., Festival Bonus, Provident Fund, Gratuity, Health/Life Insurance, Hardship Allowance"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={motorcycleLicenseRequired}
              onChange={(e) => setMotorcycleLicenseRequired(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            Requires motorcycle riding skills &amp; valid BRTA driving license
          </label>
        </fieldset>

        {/* 3. Application Process, Rolling Basis & Safeguarding */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-teal-700">
            3. Application Process, Rolling Basis &amp; Safeguarding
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
                onChange={(e) => setStatus(e.target.value as NgoJobStatus)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NOT_APPLIED_YET">Not applied yet</option>
                <option value="APPLIED_SUBMITTED">Applied (Submitted)</option>
                <option value="SHORTLISTED">Shortlisted</option>
                <option value="WRITTEN_TEST_OR_ASSESSMENT">Written Test / Assessment</option>
                <option value="CBI_INTERVIEW_SCHEDULED">CBI Panel Interview</option>
                <option value="REFERENCE_SAFEGUARDING_CHECK">Reference &amp; Safeguarding Check</option>
                <option value="SELECTED">Selected</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Required Format</label>
              <input
                type="text"
                value={applicationFormat}
                onChange={(e) => setApplicationFormat(e.target.value)}
                placeholder="e.g., Cover Letter + CV / Workday / UN P11"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Age Limit (if any)</label>
              <input
                type="text"
                value={ageLimit}
                onChange={(e) => setAgeLimit(e.target.value)}
                placeholder="e.g., Max 35/40 yrs or No upper limit"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Portal URL or Email</label>
              <input
                type="text"
                value={portalOrEmail}
                onChange={(e) => setPortalOrEmail(e.target.value)}
                placeholder="https://... or recruitment@ngo.org"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Circular / JD URL</label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://jobs.bdjobs.com/..."
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Gender &amp; Diversity Encouragement Note</label>
              <input
                type="text"
                value={diversityNote}
                onChange={(e) => setDiversityNote(e.target.value)}
                placeholder="e.g., Qualified female candidates & persons with disabilities encouraged"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isRollingBasis}
                onChange={(e) => setIsRollingBasis(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600"
              />
              Rolling Basis Recruitment (Apply ASAP!)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={safeguardingPseahRequired}
                onChange={(e) => setSafeguardingPseahRequired(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-600"
              />
              PSEAH &amp; Child Safeguarding Compliance Required
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Personal Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Track competency interview prep, referees, or P11 updates..."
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
