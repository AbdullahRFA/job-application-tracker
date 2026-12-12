'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calendar, CheckCircle2, FileSearch, Loader2, Send } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { invalidateCache } from '@/lib/cache';
import { CircularAnalysisItem } from '@/types/jobSearch';

interface BangladeshCircularTabProps {
  analyses: CircularAnalysisItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

const TRACKER_ROUTES: Record<string, string> = {
  TECH: '/applications',
  GOVT: '/govt-jobs',
  BANK: '/bank-jobs',
  UNIVERSITY: '/university-jobs',
  NGO: '/ngo-jobs',
  RESEARCH: '/research-projects',
};

export function BangladeshCircularTab({
  analyses,
  onRefresh,
  onNotify,
  onError,
}: BangladeshCircularTabProps) {
  const [rawText, setRawText] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [confirmDates, setConfirmDates] = useState<Record<string, string>>({});
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      await api.post('/circular-analysis', {
        rawText,
        sourceUrl: sourceUrl.trim() || null,
      });
      setRawText('');
      setSourceUrl('');
      onNotify('Circular analyzed. Review extracted fields and deadline below.');
      await onRefresh();
    } catch (err) {
      onError(getApiErrorMessage(err, 'Failed to analyze circular'));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmDeadline = async (item: CircularAnalysisItem) => {
    const dt = confirmDates[item.id];
    if (!dt) return;
    setConfirmingId(item.id);
    try {
      await api.patch(`/circular-analysis/${item.id}/deadline`, {
        deadline: new Date(dt).toISOString(),
      });
      onNotify('Circular deadline confirmed.');
      await onRefresh();
    } catch (err) {
      onError(getApiErrorMessage(err, 'Failed to confirm deadline'));
    } finally {
      setConfirmingId(null);
    }
  };

  const handleAddToTracker = async (item: CircularAnalysisItem) => {
    if (!item.deadline) {
      onError('Please confirm the application deadline before adding to tracker.');
      return;
    }
    const rawUrl = item.applicationUrl || item.sourceUrl || '';
    const safeUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : null;
    const org = (item.organization || 'Bangladesh Organization').slice(0, 120);
    const pos = (item.position || 'Circular Position').slice(0, 120);
    const notes = item.rawText.slice(0, 3500);

    setAddingId(item.id);
    try {
      if (item.suggestedTracker === 'UNIVERSITY') {
        await api.post('/university-jobs', {
          universityName: org,
          postName: pos,
          campusLocation: item.location?.slice(0, 200) || null,
          payScaleOrSalary: item.salary?.slice(0, 160) || null,
          experienceReq: item.experienceReq?.slice(0, 3000) || null,
          circularUrl: safeUrl,
          closingDate: item.deadline,
          notes,
        });
        invalidateCache('university_jobs_list');
        onNotify('Circular added to University Jobs Tracker!');
      } else if (item.suggestedTracker === 'GOVT') {
        await api.post('/govt-jobs', {
          ministryOrDept: org,
          postName: pos,
          educationReq: item.educationReq?.slice(0, 4000) || null,
          experienceSkills: item.experienceReq?.slice(0, 3000) || null,
          portalUrl: safeUrl,
          closingDate: item.deadline,
          notes,
        });
        invalidateCache('govt_jobs_list');
        onNotify('Circular added to Govt Jobs Tracker!');
      } else if (item.suggestedTracker === 'BANK') {
        await api.post('/bank-jobs', {
          bankName: org,
          postName: pos,
          salaryOrGrade: item.salary?.slice(0, 160) || null,
          minDegreeAndSubject: item.educationReq?.slice(0, 3000) || null,
          circularUrl: safeUrl,
          closingDate: item.deadline,
          notes,
        });
        invalidateCache('bank_jobs_list');
        onNotify('Circular added to Bank Jobs Tracker!');
      } else if (item.suggestedTracker === 'NGO') {
        await api.post('/ngo-jobs', {
          organizationName: org,
          postName: pos,
          dutyStation: item.location?.slice(0, 200) || null,
          salaryOrBand: item.salary?.slice(0, 160) || null,
          circularUrl: safeUrl,
          closingDate: item.deadline,
          notes,
        });
        invalidateCache('ngo_jobs_list');
        onNotify('Circular added to NGO / INGO Tracker!');
      } else if (item.suggestedTracker === 'RESEARCH') {
        await api.post('/research-apps', {
          institutionName: org,
          projectTitle: pos,
          countryOrLocation: item.location?.slice(0, 160) || null,
          stipendOrGrant: item.salary?.slice(0, 250) || null,
          circularUrl: safeUrl,
          closingDate: item.deadline,
          notes,
        });
        invalidateCache('research_apps_list');
        onNotify('Circular added to Research / Thesis / PhD Tracker!');
      } else {
        await api.post('/applications', {
          companyName: org,
          jobRole: pos,
          deadline: item.deadline,
          status: 'NOT_APPLIED_YET',
          jobPostLink: safeUrl,
          jobDescription: item.rawText.slice(0, 5000),
          salaryRange: item.salary ? item.salary.slice(0, 120) : null,
          action: (item.applicationProcedure || 'Review circular & apply').slice(0, 1000),
        });
        invalidateCache('applications_list');
        invalidateCache('dashboard_summary');
        onNotify('Circular added to Technical Application Tracker!');
      }
    } catch (err) {
      onError(getApiErrorMessage(err, 'Failed to add circular to tracker'));
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAnalyze}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Bangladesh Job Circular Analyzer (English &amp; বাংলা)
          </h2>
          <p className="text-xs text-slate-500">
            Paste circular text or URL. Supports Bangla dates &amp; numerals (e.g., ৬ জানুয়ারি ২০২৭) and suggests the matching tracker.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Circular URL (optional)</label>
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://erecruitment.bb.org.bd/..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Circular Text *</label>
          <textarea
            rows={5}
            required
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Organization: Bangladesh Bank&#10;Position: Assistant Director&#10;আবেদনের শেষ তারিখ: ০৬ জানুয়ারি ২০২৭"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={analyzing}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-all"
        >
          {analyzing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileSearch className="h-3.5 w-3.5" />
          )}
          {analyzing ? 'Analyzing...' : 'Analyze Circular'}
        </button>
      </form>

      <div className="space-y-3">
        {analyses.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {item.position || 'Extracted Position'} — {item.organization || 'Organization'}
                </h3>
                <p className="text-xs text-slate-500">
                  Suggested Tracker: <strong className="text-indigo-700">{item.suggestedTracker}</strong>
                  {item.location ? ` • ${item.location}` : ''}
                  {item.salary ? ` • ${item.salary}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {item.deadlineConfirmed ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Deadline: {item.deadline ? new Date(item.deadline).toLocaleDateString() : 'Confirmed'}
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    Confirm Deadline Needed
                  </span>
                )}
              </div>
            </div>

            {item.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.skills.map((s) => (
                  <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {s}
                  </span>
                ))}
              </div>
            )}

            {!item.deadlineConfirmed && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
                <Calendar className="h-4 w-4 text-amber-700" />
                <input
                  type="datetime-local"
                  value={confirmDates[item.id] ?? ''}
                  onChange={(e) =>
                    setConfirmDates((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  disabled={confirmingId === item.id}
                  onClick={() => handleConfirmDeadline(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 transition-all"
                >
                  {confirmingId === item.id && <Loader2 className="h-3 w-3 animate-spin" />}
                  {confirmingId === item.id ? 'Confirming...' : 'Confirm Deadline'}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={addingId === item.id}
                onClick={() => handleAddToTracker(item)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-all"
              >
                {addingId === item.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                {addingId === item.id ? 'Adding...' : `Add to ${item.suggestedTracker} Tracker`}
              </button>
              {TRACKER_ROUTES[item.suggestedTracker] && (
                <Link
                  href={TRACKER_ROUTES[item.suggestedTracker]}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Open {item.suggestedTracker} Tracker
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
