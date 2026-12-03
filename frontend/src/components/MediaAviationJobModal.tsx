'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import {
  MediaAviationHiringMode,
  MediaAviationJobApplication,
  MediaAviationJobStatus,
  MediaAviationSector,
} from '@/types';

interface Props {
  open: boolean;
  initial?: MediaAviationJobApplication | null;
  shareToken?: string;
  onClose: () => void;
  onSaved: () => void;
}

const SECTORS: { value: MediaAviationSector; label: string }[] = [
  { value: 'AVIATION', label: 'Aviation (Biman, US-Bangla, Novoair, Air Astra, CAAB)' },
  { value: 'MEDIA_BROADCAST', label: 'Media & Broadcast (TV Channels, Newspapers, Digital)' },
  { value: 'HOSPITALITY_TOURISM', label: 'Hospitality & Tourism (5-Star Hotels, Resorts, Travel)' },
];

const HIRING_MODES: { value: MediaAviationHiringMode; label: string }[] = [
  { value: 'ONLINE_PORTAL', label: 'Online Portal / Email' },
  { value: 'WALK_IN_GROOMING_SCREENING', label: 'Walk-In Grooming Screening' },
  { value: 'AUDITION_OR_SCREEN_TEST', label: 'Audition / Screen Test' },
  { value: 'PORTFOLIO_AND_WRITTEN', label: 'Portfolio Review + Written Test' },
];

const STATUSES: { value: MediaAviationJobStatus; label: string }[] = [
  { value: 'NOT_APPLIED_YET', label: 'Not applied yet' },
  { value: 'APPLIED_PORTFOLIO_SENT', label: 'Applied / Portfolio Sent' },
  { value: 'GROOMING_OR_AUDITION', label: 'Grooming / Audition' },
  { value: 'PRACTICAL_OR_WRITTEN_TEST', label: 'Practical / Written Test' },
  { value: 'PANEL_VIVA', label: 'Panel Viva' },
  { value: 'MEDICAL_OR_SECURITY_CLEARANCE', label: 'Medical / Security Clearance' },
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

export function MediaAviationJobModal({ open, initial, shareToken, onClose, onSaved }: Props) {
  const [organizationName, setOrganizationName] = useState('');
  const [postName, setPostName] = useState('');
  const [sector, setSector] = useState<MediaAviationSector>('AVIATION');
  const [departmentOrRoleTrack, setDepartmentOrRoleTrack] = useState('');
  const [caabLicenseOrMedical, setCaabLicenseOrMedical] = useState('');
  const [physicalGroomingRule, setPhysicalGroomingRule] = useState('');
  const [ageAndMaritalRule, setAgeAndMaritalRule] = useState('');
  const [serviceBondRule, setServiceBondRule] = useState('');
  const [portfolioOrShowreelReq, setPortfolioOrShowreelReq] = useState('');
  const [beatOrSoftwareSkills, setBeatOrSoftwareSkills] = useState('');
  const [shiftRosterRule, setShiftRosterRule] = useState('');
  const [compensationBreakdown, setCompensationBreakdown] = useState('');
  const [hiringMode, setHiringMode] = useState<MediaAviationHiringMode>('ONLINE_PORTAL');
  const [auditionOrWalkInDateTime, setAuditionOrWalkInDateTime] = useState('');
  const [auditionOrWalkInVenue, setAuditionOrWalkInVenue] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [circularUrl, setCircularUrl] = useState('');
  const [closingDate, setClosingDate] = useState('');
  const [status, setStatus] = useState<MediaAviationJobStatus>('NOT_APPLIED_YET');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setOrganizationName(initial.organizationName);
      setPostName(initial.postName);
      setSector(initial.sector);
      setDepartmentOrRoleTrack(initial.departmentOrRoleTrack ?? '');
      setCaabLicenseOrMedical(initial.caabLicenseOrMedical ?? '');
      setPhysicalGroomingRule(initial.physicalGroomingRule ?? '');
      setAgeAndMaritalRule(initial.ageAndMaritalRule ?? '');
      setServiceBondRule(initial.serviceBondRule ?? '');
      setPortfolioOrShowreelReq(initial.portfolioOrShowreelReq ?? '');
      setBeatOrSoftwareSkills(initial.beatOrSoftwareSkills ?? '');
      setShiftRosterRule(initial.shiftRosterRule ?? '');
      setCompensationBreakdown(initial.compensationBreakdown ?? '');
      setHiringMode(initial.hiringMode);
      setAuditionOrWalkInDateTime(toDateTimeLocal(initial.auditionOrWalkInDateTime));
      setAuditionOrWalkInVenue(initial.auditionOrWalkInVenue ?? '');
      setWorkLocation(initial.workLocation ?? '');
      setPortalUrl(initial.portalUrl ?? '');
      setCircularUrl(initial.circularUrl ?? '');
      setClosingDate(toDateTimeLocal(initial.closingDate));
      setStatus(initial.status);
      setNotes(initial.notes ?? '');
    } else {
      setOrganizationName('');
      setPostName('');
      setSector('AVIATION');
      setDepartmentOrRoleTrack('');
      setCaabLicenseOrMedical('');
      setPhysicalGroomingRule('');
      setAgeAndMaritalRule('');
      setServiceBondRule('');
      setPortfolioOrShowreelReq('');
      setBeatOrSoftwareSkills('');
      setShiftRosterRule('');
      setCompensationBreakdown('');
      setHiringMode('ONLINE_PORTAL');
      setAuditionOrWalkInDateTime('');
      setAuditionOrWalkInVenue('');
      setWorkLocation('');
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
        sector,
        departmentOrRoleTrack: departmentOrRoleTrack || null,
        caabLicenseOrMedical: caabLicenseOrMedical || null,
        physicalGroomingRule: physicalGroomingRule || null,
        ageAndMaritalRule: ageAndMaritalRule || null,
        serviceBondRule: serviceBondRule || null,
        portfolioOrShowreelReq: portfolioOrShowreelReq || null,
        beatOrSoftwareSkills: beatOrSoftwareSkills || null,
        shiftRosterRule: shiftRosterRule || null,
        compensationBreakdown: compensationBreakdown || null,
        hiringMode,
        auditionOrWalkInDateTime: auditionOrWalkInDateTime
          ? new Date(auditionOrWalkInDateTime).toISOString()
          : null,
        auditionOrWalkInVenue: auditionOrWalkInVenue || null,
        workLocation: workLocation || null,
        portalUrl: portalUrl || null,
        circularUrl: circularUrl || null,
        closingDate: new Date(closingDate).toISOString(),
        status,
        notes: notes || null,
      };

      if (shareToken) {
        if (initial) {
          await api.patch(`/shares/public/${shareToken}/media-aviation-jobs/${initial.id}`, payload);
        } else {
          await api.post(`/shares/public/${shareToken}/media-aviation-jobs`, payload);
        }
      } else if (initial) {
        await api.patch(`/media-aviation-jobs/${initial.id}`, payload);
      } else {
        await api.post('/media-aviation-jobs', payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save media/aviation/hospitality circular'));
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
              {initial ? 'Edit Media / Aviation / Hospitality Circular' : 'Add Media / Aviation / Hospitality Circular'}
            </h2>
            <p className="text-xs text-slate-500">
              Track CAAB licenses, physical/grooming standards, showreel/byline portfolios, Opera PMS, and walk-in/audition schedules.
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
                Airline / Media House / Hotel *
              </label>
              <input
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g., US-Bangla Airlines, Somoy TV, InterContinental Dhaka"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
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
                placeholder="e.g., Cabin Crew, AME, News Presenter, Front Office Exec"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Sector *</label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value as MediaAviationSector)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
              >
                {SECTORS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MediaAviationJobStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 1. Aviation / Grooming & Portfolio */}
          <div className="rounded-xl border border-fuchsia-200 bg-fuchsia-50/50 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-fuchsia-900">
              1. Licenses, Physical / Grooming &amp; Portfolio Requirements
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Department / Operational Track
                </label>
                <input
                  value={departmentOrRoleTrack}
                  onChange={(e) => setDepartmentOrRoleTrack(e.target.value)}
                  placeholder="e.g., Cabin Crew / Newsroom / Front-of-House / Culinary"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  CAAB License / Medical / Security
                </label>
                <input
                  value={caabLicenseOrMedical}
                  onChange={(e) => setCaabLicenseOrMedical(e.target.value)}
                  placeholder="e.g., CPL/ATPL + Class-1 Medical, Part-66 AML, Airside Clearance"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Physical &amp; Grooming Standards
                </label>
                <input
                  value={physicalGroomingRule}
                  onChange={(e) => setPhysicalGroomingRule(e.target.value)}
                  placeholder="e.g., 5'3&quot; (F) / 5'8&quot; (M), 212cm reach, 6/6 vision, swimming"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Age &amp; Marital Rule / Service Bond
                </label>
                <input
                  value={ageAndMaritalRule}
                  onChange={(e) => setAgeAndMaritalRule(e.target.value)}
                  placeholder="e.g., 18–25 yrs Unmarried"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Portfolio / Showreel / Byline Samples
                </label>
                <input
                  value={portfolioOrShowreelReq}
                  onChange={(e) => setPortfolioOrShowreelReq(e.target.value)}
                  placeholder="e.g., Screen-test video, Drive/Behance link, published bylines"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Beat / Software / Language Skills
                </label>
                <input
                  value={beatOrSoftwareSkills}
                  onChange={(e) => setBeatOrSoftwareSkills(e.target.value)}
                  placeholder="e.g., Bijoy/Avro, Premiere/DaVinci, Opera PMS, Micros POS"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 2. Shifts, Audition / Walk-In & Compensation */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              2. Hiring Mode, Audition / Walk-In &amp; Shifts
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Hiring Mode</label>
                <select
                  value={hiringMode}
                  onChange={(e) => setHiringMode(e.target.value as MediaAviationHiringMode)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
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
                  Work Location / Base
                </label>
                <input
                  value={workLocation}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  placeholder="e.g., HSIA Dhaka / Tejgaon / Gulshan / Cox's Bazar"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Audition / Walk-In Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={auditionOrWalkInDateTime}
                  onChange={(e) => setAuditionOrWalkInDateTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Audition / Walk-In Venue
                </label>
                <input
                  value={auditionOrWalkInVenue}
                  onChange={(e) => setAuditionOrWalkInVenue(e.target.value)}
                  placeholder="e.g., Baridhara Head Office / Pan Pacific Ballroom"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Shift / Roster Schedule
                </label>
                <input
                  value={shiftRosterRule}
                  onChange={(e) => setShiftRosterRule(e.target.value)}
                  placeholder="e.g., 24/7 newsroom / Flight layovers / Split shifts + Eid"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Service Bond Rule
                </label>
                <input
                  value={serviceBondRule}
                  onChange={(e) => setServiceBondRule(e.target.value)}
                  placeholder="e.g., 2–5 year type-rating service bond"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Closing / Audition Deadline *
              </label>
              <input
                type="datetime-local"
                required
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Compensation (Basic + Service Charge / Flight)
              </label>
              <input
                value={compensationBreakdown}
                onChange={(e) => setCompensationBreakdown(e.target.value)}
                placeholder="e.g., Basic + Service Charge + Duty Meals"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Circular / Notice URL
              </label>
              <input
                type="url"
                value={circularUrl}
                onChange={(e) => setCircularUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Private Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Screen test prep, grooming dress code, or portfolio links..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-fuchsia-600 focus:outline-none"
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
              className="rounded-lg bg-fuchsia-600 px-5 py-2 text-sm font-semibold text-white hover:bg-fuchsia-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : initial ? 'Save Changes' : 'Add Circular'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
