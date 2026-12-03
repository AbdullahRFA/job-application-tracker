'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  HealthcareHiringMode,
  HealthcareJobApplication,
  HealthcareJobStatus,
  HealthcareLicenseBody,
  HealthcareSectorTrack,
} from '@/types';

interface Props {
  open: boolean;
  initial?: HealthcareJobApplication | null;
  shareToken?: string;
  onClose: () => void;
  onSaved: () => void;
}

const SECTOR_TRACKS: { value: HealthcareSectorTrack; label: string }[] = [
  { value: 'PHARMA_PLANT_QA_QC', label: 'Pharma Plant (QA / QC / Production / R&D)' },
  { value: 'PHARMA_SALES_MPO', label: 'Pharma Field Sales (MPO / MIO)' },
  { value: 'PHARMA_CORPORATE_PMD', label: 'Pharma Corporate / PMD / Regulatory' },
  { value: 'HOSPITAL_DOCTOR', label: 'Hospital / Clinical Doctor' },
  { value: 'HOSPITAL_NURSE_MIDWIFE', label: 'Nurse / Midwife' },
  { value: 'DIAGNOSTIC_LAB_TECH', label: 'Medical Technologist / Diagnostic Lab' },
];

const LICENSE_BODIES: { value: HealthcareLicenseBody; label: string }[] = [
  { value: 'NONE', label: 'None (e.g., MPO / General)' },
  { value: 'PCB_GRADE_A', label: 'PCB Grade-A (Pharmacist)' },
  { value: 'BMDC', label: 'BMDC (Medical / Dental Doctor)' },
  { value: 'BNMC', label: 'BNMC (Nurse / Midwife)' },
  { value: 'STATE_MEDICAL_FACULTY', label: 'State Medical Faculty (Lab/Tech)' },
];

const HIRING_MODES: { value: HealthcareHiringMode; label: string }[] = [
  { value: 'ONLINE_PORTAL', label: 'Online Portal / Bdjobs / LinkedIn' },
  { value: 'WALK_IN_INTERVIEW', label: 'Walk-In Interview (Divisional Cities)' },
  { value: 'CV_DROP_OR_EMAIL', label: 'CV Drop / Email' },
  { value: 'HARDCOPY_POSTAL', label: 'Hardcopy / Postal' },
];

const STATUSES: { value: HealthcareJobStatus; label: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet' },
  { value: 'APPLIED_CV_SUBMITTED', label: 'Applied / CV Submitted' },
  { value: 'WALK_IN_ATTENDED', label: 'Walk-In Attended' },
  { value: 'WRITTEN_TEST', label: 'Written Test' },
  { value: 'CLINICAL_OR_PANEL_VIVA', label: 'Clinical / Panel Viva' },
  { value: 'TRAINING_OR_PROBATION', label: 'Training / Probation' },
  { value: 'OFFER_RECEIVED', label: 'Offer Received' },
  { value: 'REJECTED', label: 'Rejected' },
];

function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export function HealthcareJobModal({ open, initial, shareToken, onClose, onSaved }: Props) {
  const [organizationName, setOrganizationName] = useState('');
  const [postName, setPostName] = useState('');
  const [sectorTrack, setSectorTrack] = useState<HealthcareSectorTrack>('PHARMA_PLANT_QA_QC');
  const [licenseBody, setLicenseBody] = useState<HealthcareLicenseBody>('NONE');
  const [licenseRegType, setLicenseRegType] = useState('');
  const [degreeSubjectReq, setDegreeSubjectReq] = useState('');
  const [postgradQualification, setPostgradQualification] = useState('');
  const [cgpaOrAgeRule, setCgpaOrAgeRule] = useState('');
  const [gmpAuditCompliance, setGmpAuditCompliance] = useState('');
  const [postingLocationType, setPostingLocationType] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [transportProvided, setTransportProvided] = useState(false);
  const [shiftRosterRule, setShiftRosterRule] = useState('');
  const [motorcycleLicenseReq, setMotorcycleLicenseReq] = useState(false);
  const [hiringMode, setHiringMode] = useState<HealthcareHiringMode>('ONLINE_PORTAL');
  const [walkInDateTime, setWalkInDateTime] = useState('');
  const [walkInVenue, setWalkInVenue] = useState('');
  const [trainingDurationRule, setTrainingDurationRule] = useState('');
  const [salaryPackage, setSalaryPackage] = useState('');
  const [requiredDocuments, setRequiredDocuments] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<HealthcareJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setOrganizationName(initial.organizationName);
      setPostName(initial.postName);
      setSectorTrack(initial.sectorTrack);
      setLicenseBody(initial.licenseBody);
      setLicenseRegType(initial.licenseRegType ?? '');
      setDegreeSubjectReq(initial.degreeSubjectReq ?? '');
      setPostgradQualification(initial.postgradQualification ?? '');
      setCgpaOrAgeRule(initial.cgpaOrAgeRule ?? '');
      setGmpAuditCompliance(initial.gmpAuditCompliance ?? '');
      setPostingLocationType(initial.postingLocationType ?? '');
      setWorkLocation(initial.workLocation ?? '');
      setTransportProvided(initial.transportProvided);
      setShiftRosterRule(initial.shiftRosterRule ?? '');
      setMotorcycleLicenseReq(initial.motorcycleLicenseReq);
      setHiringMode(initial.hiringMode);
      setWalkInDateTime(toDateTimeLocal(initial.walkInDateTime));
      setWalkInVenue(initial.walkInVenue ?? '');
      setTrainingDurationRule(initial.trainingDurationRule ?? '');
      setSalaryPackage(initial.salaryPackage ?? '');
      setRequiredDocuments(initial.requiredDocuments ?? '');
      setPortalUrl(initial.portalUrl ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toDateTimeLocal(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setOrganizationName('');
      setPostName('');
      setSectorTrack('PHARMA_PLANT_QA_QC');
      setLicenseBody('NONE');
      setLicenseRegType('');
      setDegreeSubjectReq('');
      setPostgradQualification('');
      setCgpaOrAgeRule('');
      setGmpAuditCompliance('');
      setPostingLocationType('');
      setWorkLocation('');
      setTransportProvided(false);
      setShiftRosterRule('');
      setMotorcycleLicenseReq(false);
      setHiringMode('ONLINE_PORTAL');
      setWalkInDateTime('');
      setWalkInVenue('');
      setTrainingDurationRule('');
      setSalaryPackage('');
      setRequiredDocuments('');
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
        sectorTrack,
        licenseBody,
        licenseRegType: licenseRegType || null,
        degreeSubjectReq: degreeSubjectReq || null,
        postgradQualification: postgradQualification || null,
        cgpaOrAgeRule: cgpaOrAgeRule || null,
        gmpAuditCompliance: gmpAuditCompliance || null,
        postingLocationType: postingLocationType || null,
        workLocation: workLocation || null,
        transportProvided,
        shiftRosterRule: shiftRosterRule || null,
        motorcycleLicenseReq,
        hiringMode,
        walkInDateTime: walkInDateTime ? new Date(walkInDateTime).toISOString() : null,
        walkInVenue: walkInVenue || null,
        trainingDurationRule: trainingDurationRule || null,
        salaryPackage: salaryPackage || null,
        requiredDocuments: requiredDocuments || null,
        portalUrl: portalUrl || null,
        circularUrl: circularUrl || null,
        closingDate: new Date(closingDate).toISOString(),
        status,
        notes: notes || null,
      };

      if (shareToken) {
        if (initial) {
          await api.patch(`/shares/public/${shareToken}/healthcare-jobs/${initial.id}`, payload);
        } else {
          await api.post(`/shares/public/${shareToken}/healthcare-jobs`, payload);
        }
      } else if (initial) {
        await api.patch(`/healthcare-jobs/${initial.id}`, payload);
      } else {
        await api.post('/healthcare-jobs', payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save healthcare/pharma circular'));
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
              {initial ? 'Edit Healthcare / Pharma Circular' : 'Add Healthcare / Pharma Circular'}
            </h2>
            <p className="text-xs text-slate-500">
              Track BMDC/BNMC/PCB licensing, GMP/DGDA compliance, plant vs corporate posting, and walk-ins.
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

          {/* Core Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Hospital / Pharma Company *
              </label>
              <input
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g., Square Pharma, Incepta, Evercare Hospital"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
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
                placeholder="e.g., QA Officer, MPO, Medical Officer, Staff Nurse"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Sector Track *</label>
              <select
                value={sectorTrack}
                onChange={(e) => setSectorTrack(e.target.value as HealthcareSectorTrack)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              >
                {SECTOR_TRACKS.map((t) => (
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
                onChange={(e) => setStatus(e.target.value as HealthcareJobStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 1. Regulatory Council & Degree */}
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800">
              1. Regulatory License &amp; Academic Track
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Regulatory Council / License Body
                </label>
                <select
                  value={licenseBody}
                  onChange={(e) => setLicenseBody(e.target.value as HealthcareLicenseBody)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                >
                  {LICENSE_BODIES.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  License / Reg Type Rule
                </label>
                <input
                  value={licenseRegType}
                  onChange={(e) => setLicenseRegType(e.target.value)}
                  placeholder="e.g., Permanent BMDC / Active PCB Grade-A"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Required Degree &amp; Subject
                </label>
                <input
                  value={degreeSubjectReq}
                  onChange={(e) => setDegreeSubjectReq(e.target.value)}
                  placeholder="e.g., B.Pharm/M.Pharm, MBBS, B.Sc Nursing, HSC Science"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Postgrad Qualification (if any)
                </label>
                <input
                  value={postgradQualification}
                  onChange={(e) => setPostgradQualification(e.target.value)}
                  placeholder="e.g., FCPS, MD, MS, MRCP, MPH, MBA"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Age Limit / CGPA Rule
                </label>
                <input
                  value={cgpaOrAgeRule}
                  onChange={(e) => setCgpaOrAgeRule(e.target.value)}
                  placeholder="e.g., Max 30 years for fresh MPO, CGPA >= 3.0"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  GMP / Regulatory / Lab Skills
                </label>
                <input
                  value={gmpAuditCompliance}
                  onChange={(e) => setGmpAuditCompliance(e.target.value)}
                  placeholder="e.g., cGMP, ISO, HPLC/GC, USFDA/MHRA/DGDA"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 2. Posting, Shifts & Hiring Mode */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              2. Posting Location, Roster Shifts &amp; Hiring Mode
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Posting Type (Plant vs Corporate vs Hospital)
                </label>
                <input
                  value={postingLocationType}
                  onChange={(e) => setPostingLocationType(e.target.value)}
                  placeholder="e.g., Manufacturing Plant / Head Office / Anywhere in BD"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Work Location / Plant Zone
                </label>
                <input
                  value={workLocation}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  placeholder="e.g., Kaliakair Gazipur / Mohakhali Dhaka / Pabna"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Shift / Roster / Field Travel
                </label>
                <input
                  value={shiftRosterRule}
                  onChange={(e) => setShiftRosterRule(e.target.value)}
                  placeholder="e.g., Rotational 3 shifts / Daily doctor visits"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Hiring Mode</label>
                <select
                  value={hiringMode}
                  onChange={(e) => setHiringMode(e.target.value as HealthcareHiringMode)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                >
                  {HIRING_MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Walk-In Reporting Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={walkInDateTime}
                  onChange={(e) => setWalkInDateTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Walk-In Venue Address
                </label>
                <input
                  value={walkInVenue}
                  onChange={(e) => setWalkInVenue(e.target.value)}
                  placeholder="e.g., Dhaka / Chattogram / Bogura Training Center"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={transportProvided}
                  onChange={(e) => setTransportProvided(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                Pick-and-drop transport from Dhaka (for Plant)
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={motorcycleLicenseReq}
                  onChange={(e) => setMotorcycleLicenseReq(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                Motorcycle riding &amp; driving license required
              </label>
            </div>
          </div>

          {/* 3. Deadlines, Training, Salary & Links */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Closing / Walk-In Deadline *
              </label>
              <input
                type="datetime-local"
                required
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Salary / Compensation Package
              </label>
              <input
                value={salaryPackage}
                onChange={(e) => setSalaryPackage(e.target.value)}
                placeholder="e.g., BDT 35,000 + TA/DA + Incentive"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Training &amp; Confirmation Rule
              </label>
              <input
                value={trainingDurationRule}
                onChange={(e) => setTrainingDurationRule(e.target.value)}
                placeholder="e.g., 2 months classroom/field training + product exam"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Required Documents
              </label>
              <input
                value={requiredDocuments}
                onChange={(e) => setRequiredDocuments(e.target.value)}
                placeholder="e.g., Original certificates, NID, BMDC/PCB copy, 2 photos"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Career Portal / Apply URL
              </label>
              <input
                type="url"
                value={portalUrl}
                onChange={(e) => setPortalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Official Circular URL
              </label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Private Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Exam prep notes, cGMP topics, or interview contacts..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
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
              className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : initial ? 'Save Changes' : 'Add Circular'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
