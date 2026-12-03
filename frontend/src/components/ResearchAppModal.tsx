'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  ResearchAppStatus,
  ResearchApplication,
  ResearchFundingType,
  ResearchOutreachStatus,
  ResearchTrack,
} from '@/types';

interface Props {
  open: boolean;
  initial?: ResearchApplication | null;
  shareToken?: string;
  onClose: () => void;
  onSaved: () => void;
}

const TRACKS: { value: ResearchTrack; label: string }[] = [
  { value: 'PHD_APPLICATION', label: 'PhD / Doctoral Program' },
  { value: 'MASTERS_THESIS', label: "Master's Thesis / MS by Research" },
  { value: 'UNDERGRAD_THESIS', label: 'Undergraduate Thesis / Capstone' },
  { value: 'RESEARCH_PROJECT', label: 'Funded Research Project / RA / Lab' },
  { value: 'POSTDOC_FELLOWSHIP', label: 'Postdoctoral / Visiting Researcher' },
];

const OUTREACH_STATUSES: { value: ResearchOutreachStatus; label: string }[] = [
  { value: 'NOT_CONTACTED', label: 'Not Contacted Yet' },
  { value: 'EMAIL_SENT', label: 'Cold Email / Proposal Sent' },
  { value: 'FOLLOW_UP_SENT', label: 'Follow-Up Sent' },
  { value: 'POSITIVE_REPLY', label: 'Positive Reply / Call Scheduled' },
  { value: 'SUPERVISOR_CONFIRMED', label: 'Supervisor / PI Confirmed' },
  { value: 'NO_VACANCY_OR_DECLINED', label: 'No Vacancy / Declined' },
];

const FUNDING_TYPES: { value: ResearchFundingType; label: string }[] = [
  { value: 'FULLY_FUNDED_GRA_TA', label: 'Fully Funded (GRA / GTA + Tuition Waiver)' },
  { value: 'FELLOWSHIP_SCHOLARSHIP', label: 'External / Internal Fellowship or Scholarship' },
  { value: 'UNIVERSITY_GRANT', label: 'Department / PI Grant' },
  { value: 'CONFERENCE_TRAVEL_GRANT', label: 'Conference / Publication Travel Grant' },
  { value: 'SELF_FUNDED_OR_UNPAID', label: 'Self-Funded / Academic Credit' },
];

const STATUSES: { value: ResearchAppStatus; label: string }[] = [
  { value: 'SHORTLISTED_EXPLORING', label: 'Shortlisted / Exploring' },
  { value: 'SUPERVISOR_OUTREACH', label: 'Supervisor Outreach' },
  { value: 'PROPOSAL_SOP_DRAFTING', label: 'Proposal / SOP / LORs Drafting' },
  { value: 'SUBMITTED', label: 'Submitted / Enrolled' },
  { value: 'INTERVIEW_OR_DEFENSE', label: 'PI Interview / Proposal Defense' },
  { value: 'DATA_OR_LAB_EXECUTION', label: 'Data / Lab Execution' },
  { value: 'OFFER_OR_COMPLETED', label: 'Offer Accepted / Thesis Completed' },
  { value: 'REJECTED_OR_DROPPED', label: 'Rejected / Dropped' },
];

function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export function ResearchAppModal({ open, initial, shareToken, onClose, onSaved }: Props) {
  const [institutionName, setInstitutionName] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [track, setTrack] = useState<ResearchTrack>('PHD_APPLICATION');
  const [researchArea, setResearchArea] = useState('');
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorEmail, setSupervisorEmail] = useState('');
  const [outreachStatus, setOutreachStatus] = useState<ResearchOutreachStatus>('NOT_CONTACTED');
  const [fundingType, setFundingType] = useState<ResearchFundingType>('FULLY_FUNDED_GRA_TA');
  const [stipendOrGrant, setStipendOrGrant] = useState('');
  const [proposalOrSopStatus, setProposalOrSopStatus] = useState('');
  const [lorStatus, setLorStatus] = useState('');
  const [testScoresReq, setTestScoresReq] = useState('');
  const [methodologyOrTools, setMethodologyOrTools] = useState('');
  const [ethicsOrIrbReq, setEthicsOrIrbReq] = useState(false);
  const [feeWaiverOrFee, setFeeWaiverOrFee] = useState('');
  const [countryOrLocation, setCountryOrLocation] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<ResearchAppStatus>('SHORTLISTED_EXPLORING');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setInstitutionName(initial.institutionName);
      setProjectTitle(initial.projectTitle);
      setTrack(initial.track);
      setResearchArea(initial.researchArea ?? '');
      setSupervisorName(initial.supervisorName ?? '');
      setSupervisorEmail(initial.supervisorEmail ?? '');
      setOutreachStatus(initial.outreachStatus);
      setFundingType(initial.fundingType);
      setStipendOrGrant(initial.stipendOrGrant ?? '');
      setProposalOrSopStatus(initial.proposalOrSopStatus ?? '');
      setLorStatus(initial.lorStatus ?? '');
      setTestScoresReq(initial.testScoresReq ?? '');
      setMethodologyOrTools(initial.methodologyOrTools ?? '');
      setEthicsOrIrbReq(initial.ethicsOrIrbReq);
      setFeeWaiverOrFee(initial.feeWaiverOrFee ?? '');
      setCountryOrLocation(initial.countryOrLocation ?? '');
      setPortalUrl(initial.portalUrl ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toDateTimeLocal(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setInstitutionName('');
      setProjectTitle('');
      setTrack('PHD_APPLICATION');
      setResearchArea('');
      setSupervisorName('');
      setSupervisorEmail('');
      setOutreachStatus('NOT_CONTACTED');
      setFundingType('FULLY_FUNDED_GRA_TA');
      setStipendOrGrant('');
      setProposalOrSopStatus('');
      setLorStatus('');
      setTestScoresReq('');
      setMethodologyOrTools('');
      setEthicsOrIrbReq(false);
      setFeeWaiverOrFee('');
      setCountryOrLocation('');
      setPortalUrl('');
      setCircularUrl('');
      setClosingDate('');
      setStatus('SHORTLISTED_EXPLORING');
      setNotes('');
    }
    setError(null);
  }, [open, initial]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        institutionName,
        projectTitle,
        track,
        researchArea: researchArea || null,
        supervisorName: supervisorName || null,
        supervisorEmail: supervisorEmail || null,
        outreachStatus,
        fundingType,
        stipendOrGrant: stipendOrGrant || null,
        proposalOrSopStatus: proposalOrSopStatus || null,
        lorStatus: lorStatus || null,
        testScoresReq: testScoresReq || null,
        methodologyOrTools: methodologyOrTools || null,
        ethicsOrIrbReq,
        feeWaiverOrFee: feeWaiverOrFee || null,
        countryOrLocation: countryOrLocation || null,
        portalUrl: portalUrl || null,
        circularUrl: circularUrl || null,
        closingDate: closingDate ? new Date(closingDate).toISOString() : '',
        status,
        notes: notes || null,
      };

      if (shareToken) {
        if (initial) {
          await api.patch(`/shares/public/${shareToken}/research-apps/${initial.id}`, payload);
        } else {
          await api.post(`/shares/public/${shareToken}/research-apps`, payload);
        }
      } else if (initial) {
        await api.patch(`/research-apps/${initial.id}`, payload);
      } else {
        await api.post('/research-apps', payload);
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 to-violet-600" />
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initial ? 'Edit Research / Thesis / PhD Entry' : 'Add Research / Thesis / PhD Entry'}
            </h2>
            <p className="text-xs text-slate-500">
              Track supervisor outreach, SOP/proposal drafts, LORs, funding/GRA stipends, IRB ethics &amp; deadlines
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

        <form onSubmit={handleSubmit} className="space-y-5 p-6 text-sm">
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Core Program / Thesis Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                University / Institute / Lab *
              </label>
              <input
                required
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                placeholder="e.g. ETH Zurich / BUET / MIT CSAIL"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Research Topic / Thesis Title / PhD Track *
              </label>
              <input
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="e.g. PhD in Computer Science (Federated Learning)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Track</label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value as ResearchTrack)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {TRACKS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Research Area / Lab</label>
              <input
                value={researchArea}
                onChange={(e) => setResearchArea(e.target.value)}
                placeholder="e.g. AI/ML, Bioinformatics, Renewable Energy"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Country / Location</label>
              <input
                value={countryOrLocation}
                onChange={(e) => setCountryOrLocation(e.target.value)}
                placeholder="e.g. Zurich, Switzerland / Dhaka (BUET)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pipeline Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ResearchAppStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Supervisor / PI Outreach */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-900">
              1. Supervisor / Potential Advisor Outreach
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Supervisor / PI Name</label>
                <input
                  value={supervisorName}
                  onChange={(e) => setSupervisorName(e.target.value)}
                  placeholder="e.g. Prof. Dr. Jane Doe"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Supervisor Email</label>
                <input
                  type="email"
                  value={supervisorEmail}
                  onChange={(e) => setSupervisorEmail(e.target.value)}
                  placeholder="pi@university.edu"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Outreach Status</label>
                <select
                  value={outreachStatus}
                  onChange={(e) => setOutreachStatus(e.target.value as ResearchOutreachStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  {OUTREACH_STATUSES.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Funding, SOP, LORs & Requirements */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              2. Funding, Proposal / SOP, LORs &amp; Requirements
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Funding Type</label>
                <select
                  value={fundingType}
                  onChange={(e) => setFundingType(e.target.value as ResearchFundingType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  {FUNDING_TYPES.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stipend / Grant / Tuition Waiver</label>
                <input
                  value={stipendOrGrant}
                  onChange={(e) => setStipendOrGrant(e.target.value)}
                  placeholder="e.g. $34,000/yr + Full Tuition Waiver"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Proposal / SOP Status</label>
                <input
                  value={proposalOrSopStatus}
                  onChange={(e) => setProposalOrSopStatus(e.target.value)}
                  placeholder="e.g. Draft v2 (1,800 words, PI feedback pending)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">LORs (Recommenders) Status</label>
                <input
                  value={lorStatus}
                  onChange={(e) => setLorStatus(e.target.value)}
                  placeholder="e.g. 2/3 submitted (Prof. Karim pending)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Test Scores (IELTS / TOEFL / GRE)</label>
                <input
                  value={testScoresReq}
                  onChange={(e) => setTestScoresReq(e.target.value)}
                  placeholder="e.g. IELTS 7.0+ (GRE Waived)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Application Fee / Waiver</label>
                <input
                  value={feeWaiverOrFee}
                  onChange={(e) => setFeeWaiverOrFee(e.target.value)}
                  placeholder="e.g. $75 (Waiver Requested)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Methodology / Lab Tools / Stack
              </label>
              <input
                value={methodologyOrTools}
                onChange={(e) => setMethodologyOrTools(e.target.value)}
                placeholder="e.g. PyTorch, Mixed-Methods Survey, CRISPR-Cas9, SPSS"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={ethicsOrIrbReq}
                onChange={(e) => setEthicsOrIrbReq(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Ethics Board / IRB / Biosafety Approval Required
            </label>
          </div>

          {/* Deadlines & Links */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deadline (Application / Defense) *
              </label>
              <input
                type="datetime-local"
                required
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Portal URL</label>
              <input
                type="url"
                value={portalUrl}
                onChange={(e) => setPortalUrl(e.target.value)}
                placeholder="https://apply.university.edu"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lab / Call / Circular URL</label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://lab.university.edu/openings"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Research Notes, Reading List &amp; Feedback
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key papers read, interview questions, committee feedback, next milestone..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : initial ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
