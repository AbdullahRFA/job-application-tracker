'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  UniversityJobApplication,
  UniversityJobStatus,
  UniversityPostType,
  UniversitySector,
  UniversitySubmissionMode,
} from '@/types';

interface UniversityJobModalProps {
  open: boolean;
  initial?: UniversityJobApplication | null;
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

export function UniversityJobModal({
  open,
  initial,
  shareToken,
  onClose,
  onSaved,
}: UniversityJobModalProps) {
  const [universityName, setUniversityName] = useState('');
  const [sector, setSector] = useState<UniversitySector>('PUBLIC');
  const [postName, setPostName] = useState('');
  const [department, setDepartment] = useState('');
  const [faculty, setFaculty] = useState('');
  const [campusLocation, setCampusLocation] = useState('');
  const [postType, setPostType] = useState<UniversityPostType>('PERMANENT');
  const [payScaleOrSalary, setPayScaleOrSalary] = useState('');

  const [degreeSubjectAlignment, setDegreeSubjectAlignment] = useState('');
  const [minCgpaRules, setMinCgpaRules] = useState('');
  const [thirdDivisionBan, setThirdDivisionBan] = useState(true);
  const [publicationsReq, setPublicationsReq] = useState('');
  const [experienceReq, setExperienceReq] = useState('');

  const [submissionMode, setSubmissionMode] = useState<UniversitySubmissionMode>('ONLINE_AND_HARDCOPY');
  const [hardcopySets, setHardcopySets] = useState('');
  const [prescribedFormRequired, setPrescribedFormRequired] = useState(false);
  const [prescribedFormUrl, setPrescribedFormUrl] = useState('');
  const [enclosuresChecklist, setEnclosuresChecklist] = useState('');
  const [nocRequired, setNocRequired] = useState(false);
  const [portalOrEmail, setPortalOrEmail] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [memoOrRefNumber, setMemoOrRefNumber] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [hardcopyDeadline, setHardcopyDeadline] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [status, setStatus] = useState<UniversityJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setUniversityName(initial.universityName);
      setSector(initial.sector);
      setPostName(initial.postName);
      setDepartment(initial.department ?? '');
      setFaculty(initial.faculty ?? '');
      setCampusLocation(initial.campusLocation ?? '');
      setPostType(initial.postType);
      setPayScaleOrSalary(initial.payScaleOrSalary ?? '');
      setDegreeSubjectAlignment(initial.degreeSubjectAlignment ?? '');
      setMinCgpaRules(initial.minCgpaRules ?? '');
      setThirdDivisionBan(initial.thirdDivisionBan);
      setPublicationsReq(initial.publicationsReq ?? '');
      setExperienceReq(initial.experienceReq ?? '');
      setSubmissionMode(initial.submissionMode);
      setHardcopySets(initial.hardcopySets != null ? String(initial.hardcopySets) : '');
      setPrescribedFormRequired(initial.prescribedFormRequired);
      setPrescribedFormUrl(initial.prescribedFormUrl ?? '');
      setEnclosuresChecklist(initial.enclosuresChecklist ?? '');
      setNocRequired(initial.nocRequired);
      setPortalOrEmail(initial.portalOrEmail ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setMemoOrRefNumber(initial.memoOrRefNumber ?? '');
      setClosingDate(toLocalDateTimeInput(initial.closingDate));
      setHardcopyDeadline(toLocalDateTimeInput(initial.hardcopyDeadline));
      setFeeAmount(initial.feeAmount ?? '');
      setPaymentMethod(initial.paymentMethod ?? '');
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setUniversityName('');
      setSector('PUBLIC');
      setPostName('');
      setDepartment('');
      setFaculty('');
      setCampusLocation('');
      setPostType('PERMANENT');
      setPayScaleOrSalary('');
      setDegreeSubjectAlignment('');
      setMinCgpaRules('');
      setThirdDivisionBan(true);
      setPublicationsReq('');
      setExperienceReq('');
      setSubmissionMode('ONLINE_AND_HARDCOPY');
      setHardcopySets('');
      setPrescribedFormRequired(false);
      setPrescribedFormUrl('');
      setEnclosuresChecklist(
        'Attested academic certificates, transcripts, NID, character certificates, and published paper copies'
      );
      setNocRequired(false);
      setPortalOrEmail('');
      setCircularUrl('');
      setMemoOrRefNumber('');
      setClosingDate('');
      setHardcopyDeadline('');
      setFeeAmount('');
      setPaymentMethod('');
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
      universityName,
      sector,
      postName,
      department: department.trim() || null,
      faculty: faculty.trim() || null,
      campusLocation: campusLocation.trim() || null,
      postType,
      payScaleOrSalary: payScaleOrSalary.trim() || null,
      degreeSubjectAlignment: degreeSubjectAlignment.trim() || null,
      minCgpaRules: minCgpaRules.trim() || null,
      thirdDivisionBan,
      publicationsReq: publicationsReq.trim() || null,
      experienceReq: experienceReq.trim() || null,
      submissionMode,
      hardcopySets: hardcopySets.trim() ? Number(hardcopySets) : null,
      prescribedFormRequired,
      prescribedFormUrl: prescribedFormUrl.trim() || null,
      enclosuresChecklist: enclosuresChecklist.trim() || null,
      nocRequired,
      portalOrEmail: portalOrEmail.trim() || null,
      circularUrl: circularUrl.trim() || null,
      memoOrRefNumber: memoOrRefNumber.trim() || null,
      closingDate: new Date(closingDate).toISOString(),
      hardcopyDeadline: hardcopyDeadline ? new Date(hardcopyDeadline).toISOString() : null,
      feeAmount: feeAmount.trim() || null,
      paymentMethod: paymentMethod.trim() || null,
      status,
      notes: notes.trim() || null,
    };

    try {
      const basePath = shareToken ? `/shares/public/${shareToken}/university-jobs` : '/university-jobs';
      if (initial) {
        await api.patch(`${basePath}/${initial.id}`, payload);
      } else {
        await api.post(basePath, payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save university job circular'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="univ-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 id="univ-modal-title" className="text-lg font-semibold text-slate-900">
            {initial ? 'Edit University Job Circular' : 'Add University Job Circular'}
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

        {/* 1. Job Nature & Campus Details */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-violet-700">
            1. Job Nature &amp; Campus Details
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">University Name *</label>
              <input
                type="text"
                required
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
                placeholder="e.g., BUET / University of Dhaka / BRAC University"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">University Sector *</label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value as UniversitySector)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="PUBLIC">Public University</option>
                <option value="PRIVATE">Private University</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Post Name *</label>
              <input
                type="text"
                required
                value={postName}
                onChange={(e) => setPostName(e.target.value)}
                placeholder="e.g., Lecturer / Assistant Professor / Registrar"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Post Type</label>
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as UniversityPostType)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="PERMANENT">Permanent (Revenue Budget)</option>
                <option value="CONTRACTUAL">Contractual</option>
                <option value="AD_HOC">Ad-hoc</option>
                <option value="TEMPORARY">Temporary</option>
                <option value="LEAVE_VACANCY">Against Leave Vacancy</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g., Computer Science & Engineering (CSE)"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Faculty / Institute</label>
              <input
                type="text"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                placeholder="e.g., Faculty of Engineering"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Campus Location</label>
              <input
                type="text"
                value={campusLocation}
                onChange={(e) => setCampusLocation(e.target.value)}
                placeholder="e.g., Main Campus / Gazipur / Savar"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Pay Scale / Salary Package</label>
              <input
                type="text"
                value={payScaleOrSalary}
                onChange={(e) => setPayScaleOrSalary(e.target.value)}
                placeholder="e.g., Grade-9 (22,000–53,060) or Negotiable"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        </fieldset>

        {/* 2. Academic & Research Criteria */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-violet-700">
            2. Academic &amp; Research Criteria
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Degree &amp; Subject Alignment (Honours / Master&apos;s / Thesis)
              </label>
              <textarea
                rows={2}
                value={degreeSubjectAlignment}
                onChange={(e) => setDegreeSubjectAlignment(e.target.value)}
                placeholder="e.g., B.Sc & M.Sc in CSE/CS; Thesis track mandatory"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Minimum CGPA / GPA Rules (SSC, HSC, Honours, Master&apos;s)
              </label>
              <textarea
                rows={2}
                value={minCgpaRules}
                onChange={(e) => setMinCgpaRules(e.target.value)}
                placeholder="e.g., SSC/HSC min GPA 4.50/5.00; Honours/MS min CGPA 3.50/4.00"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Publications &amp; Research (Peer-reviewed, Scopus/WoS, 1st Author)
              </label>
              <textarea
                rows={2}
                value={publicationsReq}
                onChange={(e) => setPublicationsReq(e.target.value)}
                placeholder="e.g., Min 3 Scopus/WoS indexed papers (at least 1 as 1st author)"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Teaching &amp; Administrative Experience
              </label>
              <textarea
                rows={2}
                value={experienceReq}
                onChange={(e) => setExperienceReq(e.target.value)}
                placeholder="e.g., 3 yrs full-time university teaching (adjunct excluded)"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={thirdDivisionBan}
              onChange={(e) => setThirdDivisionBan(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-violet-600"
            />
            Enforces &ldquo;No Third Division / Class&rdquo; ban at any stage of education
          </label>
        </fieldset>

        {/* 3. Application & Submission Requirements */}
        <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <legend className="px-2 text-xs font-bold uppercase tracking-wider text-violet-700">
            3. Application &amp; Submission Requirements
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Submission Mode</label>
              <select
                value={submissionMode}
                onChange={(e) => setSubmissionMode(e.target.value as UniversitySubmissionMode)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ONLINE_AND_HARDCOPY">Online + Hardcopy Sets</option>
                <option value="HARDCOPY_ONLY">Hardcopy Only (Post / Registrar Office)</option>
                <option value="ONLINE_ONLY">Online Career Portal Only</option>
                <option value="EMAIL">Email Application (Private Univ)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Required Hardcopy Sets (e.g., 6–10 sets)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={hardcopySets}
                onChange={(e) => setHardcopySets(e.target.value)}
                placeholder="e.g., 8"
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
            <div>
              <label className="block text-xs font-medium text-slate-700">Hardcopy Submission Deadline</label>
              <input
                type="datetime-local"
                value={hardcopyDeadline}
                onChange={(e) => setHardcopyDeadline(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Career Portal URL or Email</label>
              <input
                type="text"
                value={portalOrEmail}
                onChange={(e) => setPortalOrEmail(e.target.value)}
                placeholder="https://career.univ.edu.bd or hr@univ.edu.bd"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Circular PDF / Notice URL</label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://www.buet.ac.bd/circular.pdf"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Prescribed Form URL</label>
              <input
                type="url"
                value={prescribedFormUrl}
                onChange={(e) => setPrescribedFormUrl(e.target.value)}
                placeholder="https://.../prescribed-form.pdf"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Memo / Reference No.</label>
              <input
                type="text"
                value={memoOrRefNumber}
                onChange={(e) => setMemoOrRefNumber(e.target.value)}
                placeholder="e.g., Reg/Estb/2026/104"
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
                  placeholder="e.g., 600 BDT"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  placeholder="Pay Order / Bank Draft"
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Application Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as UniversityJobStatus)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="NOT_APPLIED_YET">Not applied yet</option>
                <option value="APPLIED_HARDCOPY_PENDING">Applied (Hardcopy Pending)</option>
                <option value="APPLIED_SUBMITTED">Submitted (Complete)</option>
                <option value="SHORTLISTED">Shortlisted</option>
                <option value="DEMO_CLASS_OR_VIVA">Demo Class / Viva</option>
                <option value="SELECTED">Selected</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={prescribedFormRequired}
                onChange={(e) => setPrescribedFormRequired(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-violet-600"
              />
              University Prescribed Form Required
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={nocRequired}
                onChange={(e) => setNocRequired(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-violet-600"
              />
              NOC Required (যথাযথ কর্তৃপক্ষের মাধ্যমে আবেদন)
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Required Enclosures &amp; Attestation Checklist
            </label>
            <textarea
              rows={2}
              value={enclosuresChecklist}
              onChange={(e) => setEnclosuresChecklist(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Personal Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Track referee contacts, demo lecture topic, or courier tracking..."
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
