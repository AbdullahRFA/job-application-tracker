'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { invalidateCache } from '@/lib/cache';
import { CandidateCV, CandidateProfile, CandidateSkillItem } from '@/types/jobSearch';

interface CvProfileTabProps {
  profile: CandidateProfile | null;
  cvs: CandidateCV[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

export function CvProfileTab({
  profile,
  cvs,
  onRefresh,
  onNotify,
  onError,
}: CvProfileTabProps) {
  const [uploading, setUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reparsingId, setReparsingId] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [importingExtracted, setImportingExtracted] = useState(false);

  const [currentCountry, setCurrentCountry] = useState(profile?.currentCountry ?? '');
  const [workAuthorization, setWorkAuthorization] = useState(profile?.workAuthorization ?? '');
  const [educationSummary, setEducationSummary] = useState(profile?.educationSummary ?? '');
  const [workMode, setWorkMode] = useState<'ANY' | 'REMOTE' | 'HYBRID' | 'ONSITE'>(
    profile?.workMode ?? 'ANY'
  );
  const [experienceLevel, setExperienceLevel] = useState(profile?.experienceLevel ?? '');
  const [yearsOfExperience, setYearsOfExperience] = useState(
    profile?.yearsOfExperience !== null && profile?.yearsOfExperience !== undefined
      ? String(profile.yearsOfExperience)
      : ''
  );
  const [preferredTitles, setPreferredTitles] = useState(
    (profile?.preferredTitles ?? []).join(', ')
  );
  const [preferredLocations, setPreferredLocations] = useState(
    (profile?.preferredLocations ?? []).join(', ')
  );
  const [preferredIndustries, setPreferredIndustries] = useState(
    (profile?.preferredIndustries ?? []).join(', ')
  );
  const [employmentTypes, setEmploymentTypes] = useState(
    (profile?.employmentTypes ?? []).join(', ')
  );
  const [minSalary, setMinSalary] = useState(
    profile?.minSalary !== null && profile?.minSalary !== undefined ? String(profile.minSalary) : ''
  );
  const [maxSalary, setMaxSalary] = useState(
    profile?.maxSalary !== null && profile?.maxSalary !== undefined ? String(profile.maxSalary) : ''
  );
  const [experienceText, setExperienceText] = useState(
    (profile?.experienceItems ?? []).join('\n')
  );
  const [projectText, setProjectText] = useState((profile?.projectItems ?? []).join('\n'));
  const [skills, setSkills] = useState<CandidateSkillItem[]>(profile?.skillItems ?? []);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillStatus, setNewSkillStatus] = useState<'DEMONSTRATED' | 'LEARNING'>('DEMONSTRATED');

  useEffect(() => {
    if (!profile) return;
    setCurrentCountry(profile.currentCountry ?? '');
    setWorkAuthorization(profile.workAuthorization ?? '');
    setEducationSummary(profile.educationSummary ?? '');
    setWorkMode(profile.workMode ?? 'ANY');
    setExperienceLevel(profile.experienceLevel ?? '');
    setYearsOfExperience(
      profile.yearsOfExperience !== null && profile.yearsOfExperience !== undefined
        ? String(profile.yearsOfExperience)
        : ''
    );
    setPreferredTitles((profile.preferredTitles ?? []).join(', '));
    setPreferredLocations((profile.preferredLocations ?? []).join(', '));
    setPreferredIndustries((profile.preferredIndustries ?? []).join(', '));
    setEmploymentTypes((profile.employmentTypes ?? []).join(', '));
    setMinSalary(
      profile.minSalary !== null && profile.minSalary !== undefined ? String(profile.minSalary) : ''
    );
    setMaxSalary(
      profile.maxSalary !== null && profile.maxSalary !== undefined ? String(profile.maxSalary) : ''
    );
    setExperienceText((profile.experienceItems ?? []).join('\n'));
    setProjectText((profile.projectItems ?? []).join('\n'));
    setSkills(profile.skillItems ?? []);
  }, [profile]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('cv', file);
      await api.post('/cvs/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onNotify('CV uploaded and parsed. Review extracted details below.');
      await onRefresh();
    } catch (err) {
      onError(getApiErrorMessage(err, 'Failed to upload CV'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleApplyExtractedToProfile = async (cv: CandidateCV) => {
    const ext = cv.extractedData;
    if (!ext) return;

    const nextEducation =
      ext.education && ext.education.length > 0
        ? ext.education.join(' | ')
        : educationSummary;
    const nextExpItems =
      ext.experience && ext.experience.length > 0
        ? ext.experience
        : experienceText
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean);
    const nextProjItems =
      ext.projects && ext.projects.length > 0
        ? ext.projects
        : projectText
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean);
    const nextYears =
      typeof ext.estimatedYearsExperience === 'number'
        ? ext.estimatedYearsExperience
        : yearsOfExperience
          ? Number(yearsOfExperience)
          : null;

    const existingLower = new Set(skills.map((s) => s.name.toLowerCase()));
    const additions: CandidateSkillItem[] = (ext.technicalSkills ?? [])
      .filter((s) => !existingLower.has(s.toLowerCase()))
      .map((name) => ({ name, status: 'DEMONSTRATED' }));
    const nextSkills = [...skills, ...additions];

    // Update UI immediately
    setEducationSummary(nextEducation);
    setExperienceText(nextExpItems.join('\n'));
    setProjectText(nextProjItems.join('\n'));
    if (nextYears !== null) setYearsOfExperience(String(nextYears));
    setSkills(nextSkills);

    // Persist immediately to backend so user doesn't need an extra click
    setImportingExtracted(true);
    try {
      await api.patch('/candidate-profile', {
        educationSummary: nextEducation.trim() || null,
        experienceItems: nextExpItems,
        projectItems: nextProjItems,
        yearsOfExperience: nextYears,
        skillItems: nextSkills,
        languages: ext.languages ?? [],
        verifiedFields: { profileVerified: true },
      });
      await api.post('/job-matches/calculate', {});
      invalidateCache('job_search_bundle');
      onNotify(`Imported & saved extracted data from ${cv.fileName} and updated job matches!`);
      await onRefresh();
    } catch (err) {
      onError(getApiErrorMessage(err, 'Failed to save extracted CV info to profile'));
    } finally {
      setImportingExtracted(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const splitCsv = (s: string) =>
        s
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
      const splitLines = (s: string) =>
        s
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean);

      await api.patch('/candidate-profile', {
        currentCountry: currentCountry.trim() || null,
        workAuthorization: workAuthorization.trim() || null,
        educationSummary: educationSummary.trim() || null,
        workMode,
        experienceLevel: experienceLevel.trim() || null,
        yearsOfExperience: yearsOfExperience ? Number(yearsOfExperience) : null,
        preferredTitles: splitCsv(preferredTitles),
        preferredLocations: splitCsv(preferredLocations),
        preferredIndustries: splitCsv(preferredIndustries),
        employmentTypes: splitCsv(employmentTypes),
        minSalary: minSalary ? Number(minSalary) : null,
        maxSalary: maxSalary ? Number(maxSalary) : null,
        experienceItems: splitLines(experienceText),
        projectItems: splitLines(projectText),
        skillItems: skills,
        verifiedFields: { profileVerified: true },
      });
      await api.post('/job-matches/calculate', {});
      invalidateCache('job_search_bundle');
      onNotify('Candidate profile saved and job matches recalculated for your current profile.');
      await onRefresh();
    } catch (err) {
      onError(getApiErrorMessage(err, 'Failed to save candidate profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const activeCv = cvs.find((c) => c.isActive) ?? cvs[0] ?? null;

  return (
    <div className="space-y-6">
      {/* CV Upload & Versions */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              CV Upload &amp; Version Management
            </h2>
            <p className="text-xs text-slate-500">
              Upload PDF, DOCX, or TXT (max 5 MB). Your CVs are private and never shared.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-all">
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {uploading ? 'Uploading & Parsing...' : 'Upload CV'}
            <input
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        {cvs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
            No CV uploaded yet. Upload your CV to extract skills, education, and experience automatically.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {cvs.map((cv) => (
              <div key={cv.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="h-4 w-4 text-indigo-600" />
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {cv.fileName}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      v{cv.versionNumber} • {cv.fileType}
                    </span>
                    {cv.isActive && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Active
                      </span>
                    )}
                    {cv.extractionConfidence !== null && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                        Confidence: {Math.round(cv.extractionConfidence * 100)}%
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Uploaded {new Date(cv.uploadedAt).toLocaleString()} • Status: {cv.parsingStatus}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {!cv.isActive && (
                    <button
                      type="button"
                      disabled={activatingId === cv.id}
                      onClick={async () => {
                        setActivatingId(cv.id);
                        try {
                          await api.patch(`/cvs/${cv.id}/activate`);
                          invalidateCache('job_search_bundle');
                          onNotify(`Activated ${cv.fileName}`);
                          await onRefresh();
                        } catch (err) {
                          onError(getApiErrorMessage(err, 'Failed to activate CV'));
                        } finally {
                          setActivatingId(null);
                        }
                      }}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                    >
                      {activatingId === cv.id ? 'Activating...' : 'Set Active'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={reparsingId === cv.id}
                    onClick={async () => {
                      setReparsingId(cv.id);
                      try {
                        await api.post(`/cvs/${cv.id}/reparse`);
                        invalidateCache('job_search_bundle');
                        onNotify(`Reparsed ${cv.fileName}`);
                        await onRefresh();
                      } catch (err) {
                        onError(getApiErrorMessage(err, 'Failed to reparse CV'));
                      } finally {
                        setReparsingId(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${reparsingId === cv.id ? 'animate-spin' : ''}`} />
                    {reparsingId === cv.id ? 'Reparsing...' : 'Reparse'}
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === cv.id}
                    onClick={async () => {
                      if (
                        !window.confirm(
                          `Delete ${cv.fileName}? Related extracted skills, experience, and education will also be removed from your profile.`
                        )
                      ) {
                        return;
                      }
                      setDeletingId(cv.id);
                      try {
                        await api.delete(`/cvs/${cv.id}`);
                        invalidateCache('job_search_bundle');
                        onNotify(`${cv.fileName} and its extracted profile data were deleted.`);
                        await onRefresh();
                      } catch (err) {
                        onError(getApiErrorMessage(err, 'Failed to delete CV'));
                      } finally {
                        setDeletingId(null);
                      }
                    }}
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    aria-label={`Delete ${cv.fileName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeCv?.extractedData && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-indigo-950">
                Extraction Review ({activeCv.fileName})
              </p>
              <button
                type="button"
                disabled={importingExtracted}
                onClick={() => handleApplyExtractedToProfile(activeCv)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-all"
              >
                {importingExtracted && <Loader2 className="h-3 w-3 animate-spin" />}
                {importingExtracted ? 'Importing & Saving...' : 'Import & Save to Profile Instantly'}
              </button>
            </div>
            <div className="grid gap-2 text-xs text-slate-700 sm:grid-cols-2">
              <p>
                <strong>Detected Skills:</strong>{' '}
                {(activeCv.extractedData.technicalSkills ?? []).join(', ') || 'None detected'}
              </p>
              <p>
                <strong>Languages:</strong>{' '}
                {(activeCv.extractedData.languages ?? []).join(', ') || 'None detected'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Candidate Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Verified Candidate Profile &amp; Preferences
            </h2>
            <p className="text-xs text-slate-500">
              Manually verify or edit extracted information. Matching uses verified profile fields.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-all"
          >
            {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {savingProfile ? 'Saving & Matching...' : 'Save Verified Profile'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Current Country</label>
            <input
              type="text"
              value={currentCountry}
              onChange={(e) => setCurrentCountry(e.target.value)}
              placeholder="e.g. Bangladesh"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Work Authorization</label>
            <input
              type="text"
              value={workAuthorization}
              onChange={(e) => setWorkAuthorization(e.target.value)}
              placeholder="e.g. Authorized in BD / Remote Global"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Preferred Work Mode</label>
            <select
              value={workMode}
              onChange={(e) =>
                setWorkMode(e.target.value as 'ANY' | 'REMOTE' | 'HYBRID' | 'ONSITE')
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="ANY">Any</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">Onsite</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select level</option>
              <option value="INTERN">Intern / Trainee</option>
              <option value="ENTRY">Entry / Junior</option>
              <option value="MID">Mid-Level</option>
              <option value="SENIOR">Senior / Lead</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Years of Experience</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={yearsOfExperience}
              onChange={(e) => setYearsOfExperience(e.target.value)}
              placeholder="e.g. 2"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Preferred Job Titles (comma-separated)
            </label>
            <input
              type="text"
              value={preferredTitles}
              onChange={(e) => setPreferredTitles(e.target.value)}
              placeholder="Software Engineer, Backend Developer"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Preferred Locations (comma-separated)
            </label>
            <input
              type="text"
              value={preferredLocations}
              onChange={(e) => setPreferredLocations(e.target.value)}
              placeholder="Dhaka, Remote, Worldwide"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Preferred Industries (comma-separated)
            </label>
            <input
              type="text"
              value={preferredIndustries}
              onChange={(e) => setPreferredIndustries(e.target.value)}
              placeholder="Software, FinTech, AI"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Employment Types (comma-separated)
            </label>
            <input
              type="text"
              value={employmentTypes}
              onChange={(e) => setEmploymentTypes(e.target.value)}
              placeholder="Full-time, Contract"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Min Expected Salary</label>
            <input
              type="number"
              min="0"
              value={minSalary}
              onChange={(e) => setMinSalary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Max Expected Salary</label>
            <input
              type="number"
              min="0"
              value={maxSalary}
              onChange={(e) => setMaxSalary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Education Summary</label>
          <input
            type="text"
            value={educationSummary}
            onChange={(e) => setEducationSummary(e.target.value)}
            placeholder="e.g. B.Sc. in Computer Science & Engineering"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Verified Work Experience (one entry per line)
            </label>
            <textarea
              rows={3}
              value={experienceText}
              onChange={(e) => setExperienceText(e.target.value)}
              placeholder="Software Engineer at XYZ (2024–2026) — Built REST APIs"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Verified Projects (one entry per line)
            </label>
            <textarea
              rows={3}
              value={projectText}
              onChange={(e) => setProjectText(e.target.value)}
              placeholder="Job Application Tracker (Next.js, Express, Prisma)"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Skills with Learning vs Demonstrated */}
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <label className="block text-xs font-semibold text-slate-800">
            Skills &amp; Learning Status (Learning skills receive partial match credit)
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="Add skill (e.g. TypeScript)"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <select
              value={newSkillStatus}
              onChange={(e) => setNewSkillStatus(e.target.value as 'DEMONSTRATED' | 'LEARNING')}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="DEMONSTRATED">Demonstrated</option>
              <option value="LEARNING">Learning</option>
            </select>
            <button
              type="button"
              onClick={() => {
                const name = newSkillName.trim();
                if (!name) return;
                setSkills((prev) => [
                  ...prev.filter((s) => s.name.toLowerCase() !== name.toLowerCase()),
                  { name, status: newSkillStatus },
                ]);
                setNewSkillName('');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" /> Add Skill
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {skills.map((s) => (
              <span
                key={s.name}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                  s.status === 'LEARNING'
                    ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                    : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                }`}
              >
                {s.name} ({s.status === 'LEARNING' ? 'Learning' : 'Verified'})
                <button
                  type="button"
                  onClick={() => setSkills((prev) => prev.filter((x) => x.name !== s.name))}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label={`Remove ${s.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
