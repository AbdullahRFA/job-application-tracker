'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bookmark,
  Briefcase,
  Calculator,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSearch,
  FileText,
  GraduationCap,
  HelpCircle,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/components/AppShell';
import { LoadingSpinnerCard, TopLoadingBar } from '@/components/ActionFeedback';
import { AddToTrackerModal } from '@/components/job-search/AddToTrackerModal';
import { BangladeshCircularTab } from '@/components/job-search/BangladeshCircularTab';
import { CvProfileTab } from '@/components/job-search/CvProfileTab';
import { api, getApiErrorMessage } from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import {
  CandidateCV,
  CandidateProfile,
  CircularAnalysisItem,
  CoverLetterItem,
  DiscoveredJob,
  EligibilityStatus,
  JobMatchItem,
  JobSearchAnalyticsData,
  JobSourceStatusItem,
  SavedJobItem,
  SkillGapItem,
} from '@/types/jobSearch';

type TabKey =
  | 'discover'
  | 'cv_profile'
  | 'skill_gaps'
  | 'cover_letters'
  | 'saved'
  | 'circulars'
  | 'analytics';

const ELIGIBILITY_BADGE: Record<
  EligibilityStatus,
  { label: string; classes: string; icon: React.ComponentType<{ className?: string }> }
> = {
  ELIGIBLE: {
    label: 'Eligible',
    classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    icon: CheckCircle2,
  },
  INELIGIBLE: {
    label: 'Ineligible',
    classes: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
    icon: XCircle,
  },
  UNKNOWN: {
    label: 'Unknown',
    classes: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
    icon: HelpCircle,
  },
};

export default function JobSearchPage() {
  const [tab, setTab] = useState<TabKey>('discover');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [cvs, setCvs] = useState<CandidateCV[]>([]);
  const [jobs, setJobs] = useState<DiscoveredJob[]>([]);
  const [matches, setMatches] = useState<JobMatchItem[]>([]);
  const [skillGaps, setSkillGaps] = useState<SkillGapItem[]>([]);
  const [coverLetters, setCoverLetters] = useState<CoverLetterItem[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJobItem[]>([]);
  const [circulars, setCirculars] = useState<CircularAnalysisItem[]>([]);
  const [sourcesStatus, setSourcesStatus] = useState<JobSourceStatusItem[]>([]);
  const [analytics, setAnalytics] = useState<JobSearchAnalyticsData | null>(null);

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [matching, setMatching] = useState(false);

  // Filters
  const [searchText, setSearchText] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [eligibilityFilter, setEligibilityFilter] = useState('');

  // Cover letter editor state
  const [selectedCoverId, setSelectedCoverId] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState('');
  const [savingCover, setSavingCover] = useState(false);

  // Add to tracker modal
  const [trackerModalJob, setTrackerModalJob] = useState<{
    job: DiscoveredJob;
    savedJobId: string | null;
  } | null>(null);

  const loadAll = useCallback(async () => {
    const CACHE_KEY = 'job_search_bundle';
    const cached = getCached<{
      profile: CandidateProfile | null;
      cvs: CandidateCV[];
      jobs: DiscoveredJob[];
      matches: JobMatchItem[];
      skillGaps: SkillGapItem[];
      coverLetters: CoverLetterItem[];
      savedJobs: SavedJobItem[];
      circulars: CircularAnalysisItem[];
      sourcesStatus: JobSourceStatusItem[];
      analytics: JobSearchAnalyticsData | null;
    }>(CACHE_KEY);

    if (cached) {
      setProfile(cached.profile);
      setCvs(cached.cvs);
      setJobs(cached.jobs);
      setMatches(cached.matches);
      setSkillGaps(cached.skillGaps);
      setCoverLetters(cached.coverLetters);
      setSavedJobs(cached.savedJobs);
      setCirculars(cached.circulars);
      setSourcesStatus(cached.sourcesStatus);
      setAnalytics(cached.analytics);
      setLoading(false);
    }

    try {
      const res = await api.get('/job-search/bundle');
      const data = res.data.data;

      setProfile(data.profile);
      setCvs(data.cvs);
      setJobs(data.jobs);
      setMatches(data.matches);
      setSkillGaps(data.skillGaps);
      setCoverLetters(data.coverLetters);
      setSavedJobs(data.savedJobs);
      setCirculars(data.circulars);
      setSourcesStatus(data.sourcesStatus);
      setAnalytics(data.analytics);
      setCached(CACHE_KEY, data);

      if (data.coverLetters.length > 0 && !selectedCoverId) {
        const first = data.coverLetters[0] as CoverLetterItem;
        setSelectedCoverId(first.id);
        setDraftContent(first.content);
      }
    } catch (err) {
      if (!cached) {
        setError(getApiErrorMessage(err, 'Failed to load Job Search workspace'));
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCoverId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSyncSources = async () => {
    setError(null);
    setSyncing(true);
    try {
      const res = await api.post('/discovered-jobs/sync', { limitPerSource: 25 });
      const results = res.data.data.results as { sourceName: string; status: string; jobsCollected: number }[];
      const total = results.reduce((acc, r) => acc + r.jobsCollected, 0);
      setNotice(`Synced ${total} jobs across ${results.length} sources. Calculating matches...`);
      await api.post('/job-matches/calculate', {});
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to sync external job sources'));
    } finally {
      setSyncing(false);
    }
  };

  const handleCalculateMatches = async () => {
    setError(null);
    setMatching(true);
    try {
      const res = await api.post('/job-matches/calculate', {});
      setNotice(res.data.message);
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to calculate job matches'));
    } finally {
      setMatching(false);
    }
  };

  const handleSaveJob = async (jobId: string) => {
    setError(null);
    try {
      await api.post('/saved-jobs', { jobId });
      setNotice('Job saved for review.');
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save job'));
    }
  };

  const handleGenerateCoverLetter = async (jobId: string) => {
    setError(null);
    try {
      const res = await api.post('/cover-letters/generate', { jobId });
      const cl = res.data.data.coverLetter as CoverLetterItem;
      setNotice('Evidence-based cover letter generated.');
      await loadAll();
      setSelectedCoverId(cl.id);
      setDraftContent(cl.content);
      setTab('cover_letters');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to generate cover letter'));
    }
  };

  const handleSaveCoverLetter = async () => {
    if (!selectedCoverId) return;
    setSavingCover(true);
    try {
      await api.patch(`/cover-letters/${selectedCoverId}`, { content: draftContent });
      setNotice('Cover letter saved.');
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update cover letter'));
    } finally {
      setSavingCover(false);
    }
  };

  const handleExportCoverLetter = async (id: string, format: 'docx' | 'txt') => {
    try {
      const res = await api.get(`/cover-letters/${id}/export`, {
        params: { format },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `cover-letter.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export cover letter'));
    }
  };

  const matchByJobId = useMemo(() => {
    const map = new Map<string, JobMatchItem>();
    for (const m of matches) {
      const existing = map.get(m.jobId);
      if (
        !existing ||
        new Date(m.calculatedAt).getTime() > new Date(existing.calculatedAt).getTime()
      ) {
        map.set(m.jobId, m);
      }
    }
    return map;
  }, [matches]);

  const savedByJobId = useMemo(() => {
    const map = new Map<string, SavedJobItem>();
    for (const s of savedJobs) map.set(s.jobId, s);
    return map;
  }, [savedJobs]);

  const filteredJobs = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const sk = skillFilter.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();

    return [...jobs]
      .filter((job) => {
        if (q && !`${job.title} ${job.company} ${job.description}`.toLowerCase().includes(q)) {
          return false;
        }
        if (
          sk &&
          !job.requiredSkills.some((s) => s.toLowerCase().includes(sk)) &&
          !job.preferredSkills.some((s) => s.toLowerCase().includes(sk))
        ) {
          return false;
        }
        if (loc && !(job.location || '').toLowerCase().includes(loc)) {
          return false;
        }
        if (sourceFilter && job.sourceName !== sourceFilter) {
          return false;
        }
        if (eligibilityFilter) {
          const m = matchByJobId.get(job.id);
          if (!m || m.eligibilityStatus !== eligibilityFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ma = matchByJobId.get(a.id)?.totalScore ?? -1;
        const mb = matchByJobId.get(b.id)?.totalScore ?? -1;
        return mb - ma;
      });
  }, [jobs, searchText, skillFilter, locationFilter, sourceFilter, eligibilityFilter, matchByJobId]);

  const activeCoverLetter = coverLetters.find((c) => c.id === selectedCoverId) ?? null;

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'discover', label: 'Discover & Matches', icon: Search },
    { key: 'cv_profile', label: 'My CV & Profile', icon: UserCheck },
    { key: 'skill_gaps', label: 'Skill Gaps', icon: GraduationCap },
    { key: 'cover_letters', label: 'Cover Letter Studio', icon: FileText },
    { key: 'saved', label: `Saved Jobs (${savedJobs.length})`, icon: Bookmark },
    { key: 'circulars', label: 'BD Circulars', icon: FileSearch },
    { key: 'analytics', label: 'Analytics & Report', icon: BarChart3 },
  ];

  return (
    <AppShell>
      <TopLoadingBar active={loading || syncing || matching || savingCover} />
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <h1 className="text-2xl font-bold text-slate-900">
                Job Search &amp; AI Intelligence
              </h1>
            </div>
            <p className="text-sm text-slate-600">
              CV parsing, external job discovery, 3-state eligibility, weighted match scoring, skill gaps &amp; evidence-based cover letters.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSyncSources}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing Sources...' : 'Sync External Jobs'}
            </button>
            <button
              type="button"
              onClick={handleCalculateMatches}
              disabled={matching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-all"
            >
              {matching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Calculator className="h-3.5 w-3.5" />
              )}
              {matching ? 'Calculating...' : 'Recalculate Matches'}
            </button>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div role="alert" className="animate-slide-up rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="animate-slide-up rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            {notice}
          </div>
        )}

        {loading ? (
          <LoadingSpinnerCard label="Loading Job Search workspace..." />
        ) : (
          <>
            {/* 1. DISCOVER & MATCHES */}
            {tab === 'discover' && (
              <div className="space-y-5">
                {/* Source Health Pills */}
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                  <span className="font-semibold text-slate-700">External Sources:</span>
                  {sourcesStatus.map((s) => (
                    <span
                      key={s.sourceName}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${
                        s.latestSync?.status === 'FAILED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {s.sourceName}: {s.totalJobs} jobs
                    </span>
                  ))}
                </div>

                {/* Search & Filters */}
                <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Search title, company..."
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={skillFilter}
                    onChange={(e) => setSkillFilter(e.target.value)}
                    placeholder="Filter by skill (e.g. React)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    placeholder="Location (e.g. Worldwide)"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="">All Sources</option>
                    <option value="Himalayas">Himalayas</option>
                    <option value="Jobicy">Jobicy</option>
                    <option value="RemoteOK">RemoteOK</option>
                    <option value="Remotive">Remotive</option>
                  </select>
                  <select
                    value={eligibilityFilter}
                    onChange={(e) => setEligibilityFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="">All Eligibility</option>
                    <option value="ELIGIBLE">Eligible</option>
                    <option value="UNKNOWN">Unknown</option>
                    <option value="INELIGIBLE">Ineligible</option>
                  </select>
                </div>

                {filteredJobs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
                    No discovered jobs match your filters yet. Click <strong>Sync External Jobs</strong> above to fetch live remote opportunities from Himalayas, Jobicy, RemoteOK, and Remotive!
                  </div>
                ) : (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {filteredJobs.map((job) => {
                      const match = matchByJobId.get(job.id);
                      const saved = savedByJobId.get(job.id);
                      const elig = match
                        ? ELIGIBILITY_BADGE[match.eligibilityStatus]
                        : ELIGIBILITY_BADGE.UNKNOWN;
                      const EligIcon = elig.icon;

                      return (
                        <div
                          key={job.id}
                          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                                <p className="text-xs font-medium text-slate-600">
                                  {job.company} • {job.location || 'Unspecified location'} •{' '}
                                  <span className="text-indigo-700">{job.sourceName}</span>
                                </p>
                              </div>
                              <div className="flex flex-col items-end gap-1 shrink-0">
                                {match && (
                                  <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                                    {match.totalScore}% Match
                                  </span>
                                )}
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${elig.classes}`}
                                >
                                  <EligIcon className="h-3 w-3" />
                                  {elig.label}
                                </span>
                              </div>
                            </div>

                            {match && (
                              <div className="rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-700 space-y-1">
                                <div className="flex flex-wrap gap-3 font-medium">
                                  <span>Skill (45%): {match.skillScore}%</span>
                                  <span>Relevance (30%): {match.relevanceScore}%</span>
                                  <span>Experience (25%): {match.experienceScore}%</span>
                                </div>
                                {match.explanation.eligibilityReasons?.[0] && (
                                  <p className="text-slate-600">
                                    <strong>Eligibility:</strong> {match.explanation.eligibilityReasons[0]}
                                  </p>
                                )}
                                {match.matchedSkills.length > 0 && (
                                  <p className="text-emerald-700">
                                    <strong>Matched:</strong>{' '}
                                    {match.matchedSkills
                                      .slice(0, 6)
                                      .map((s) => (s.status === 'LEARNING' ? `${s.name} (learning)` : s.name))
                                      .join(', ')}
                                  </p>
                                )}
                                {match.missingSkills.length > 0 && (
                                  <p className="text-rose-700">
                                    <strong>Missing:</strong>{' '}
                                    {match.missingSkills
                                      .slice(0, 6)
                                      .map((s) => s.name)
                                      .join(', ')}
                                  </p>
                                )}
                              </div>
                            )}

                            <p className="line-clamp-2 text-xs text-slate-600">{job.description}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setTrackerModalJob({ job, savedJobId: saved?.id ?? null })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              <Briefcase className="h-3.5 w-3.5" />
                              {saved?.linkedApplicationId ? 'Tracked' : 'Add to Tracker'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleGenerateCoverLetter(job.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <FileText className="h-3.5 w-3.5" /> Cover Letter
                            </button>
                            {!saved && (
                              <button
                                type="button"
                                onClick={() => handleSaveJob(job.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                <Bookmark className="h-3.5 w-3.5" /> Save
                              </button>
                            )}
                            <a
                              href={job.applicationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                            >
                              View Post <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2. MY CV & PROFILE */}
            {tab === 'cv_profile' && (
              <CvProfileTab
                profile={profile}
                cvs={cvs}
                onRefresh={loadAll}
                onNotify={(m) => {
                  setError(null);
                  setNotice(m);
                }}
                onError={(m) => setError(m)}
              />
            )}

            {/* 3. SKILL GAPS */}
            {tab === 'skill_gaps' && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Prioritized Skill Gap Analysis &amp; Learning Roadmap
                  </h2>
                  <p className="text-xs text-slate-500">
                    Missing skills ranked by frequency, mandatory requirement weight, and preferred title relevance.
                  </p>
                </div>
                {skillGaps.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Calculate matches first to see prioritized skill gaps across discovered jobs.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {skillGaps.map((g) => (
                      <div key={g.skill} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">{g.skill}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                g.priorityLabel === 'HIGH'
                                  ? 'bg-rose-100 text-rose-700'
                                  : g.priorityLabel === 'MEDIUM'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {g.priorityLabel} PRIORITY
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">{g.recommendation}</p>
                        </div>
                        <div className="text-right text-xs text-slate-500 tabular-nums">
                          <p>Appears in {g.frequency} job(s)</p>
                          <p>{g.mandatoryCount} mandatory</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. COVER LETTER STUDIO */}
            {tab === 'cover_letters' && (
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900">Your Drafts</h2>
                  {coverLetters.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Click &quot;Cover Letter&quot; on any job in Discover &amp; Matches to generate an evidence-based draft.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {coverLetters.map((cl) => (
                        <div
                          key={cl.id}
                          className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-xs transition-colors ${
                            selectedCoverId === cl.id
                              ? 'border-indigo-500 bg-indigo-50/70'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCoverId(cl.id);
                              setDraftContent(cl.content);
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <p className="font-semibold text-slate-900 truncate">
                              {cl.title || cl.job?.title || 'Cover Letter'}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {new Date(cl.updatedAt).toLocaleDateString()}
                            </p>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete draft ${cl.title || 'Cover Letter'}`}
                            onClick={async () => {
                              if (!window.confirm('Delete this cover letter draft?')) return;
                              const prevList = coverLetters;
                              const nextList = prevList.filter((item) => item.id !== cl.id);
                              setCoverLetters(nextList);
                              if (selectedCoverId === cl.id) {
                                const nextSelected = nextList[0] ?? null;
                                setSelectedCoverId(nextSelected ? nextSelected.id : null);
                                setDraftContent(nextSelected ? nextSelected.content : '');
                              }
                              setNotice('Cover letter draft deleted.');
                              try {
                                await api.delete(`/cover-letters/${cl.id}`);
                              } catch (err) {
                                setCoverLetters(prevList);
                                setNotice(null);
                                setError(getApiErrorMessage(err, 'Failed to delete cover letter draft'));
                              }
                            }}
                            className="shrink-0 rounded-md p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                  {activeCoverLetter ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-slate-900">
                          {activeCoverLetter.title}
                        </h2>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleSaveCoverLetter}
                            disabled={savingCover}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            {savingCover ? 'Saving...' : 'Save Draft'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportCoverLetter(activeCoverLetter.id, 'docx')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Download className="h-3.5 w-3.5" /> DOCX
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportCoverLetter(activeCoverLetter.id, 'txt')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Download className="h-3.5 w-3.5" /> TXT
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={14}
                        value={draftContent}
                        onChange={(e) => setDraftContent(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 p-3.5 text-xs leading-relaxed text-slate-800"
                      />

                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1.5">
                        <p className="text-xs font-semibold text-emerald-900">
                          Verified Evidence References (No Fabricated Claims)
                        </p>
                        <ul className="list-disc pl-4 text-xs text-emerald-800 space-y-1">
                          {activeCoverLetter.evidenceReferences.map((ev, idx) => (
                            <li key={idx}>
                              <strong>[{ev.source}]</strong> {ev.claim}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500">Select or generate a cover letter draft.</p>
                  )}
                </div>
              </div>
            )}

            {/* 5. SAVED JOBS */}
            {tab === 'saved' && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <h2 className="text-base font-semibold text-slate-900">Saved Jobs</h2>
                {savedJobs.length === 0 ? (
                  <p className="text-sm text-slate-500">No saved jobs yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {savedJobs.map((s) => (
                      <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {s.job.title} — <span className="font-medium text-slate-600">{s.job.company}</span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {s.job.sourceName} • Saved {new Date(s.savedAt).toLocaleDateString()}
                            {s.linkedApplication && (
                              <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                                Tracker Status: {s.linkedApplication.status}
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {!s.linkedApplicationId && (
                            <button
                              type="button"
                              onClick={() => setTrackerModalJob({ job: s.job, savedJobId: s.id })}
                              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              Add to Application Tracker
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              await api.delete(`/saved-jobs/${s.id}`);
                              setNotice('Saved job removed.');
                              await loadAll();
                            }}
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                            aria-label="Remove saved job"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 6. BANGLADESH CIRCULARS */}
            {tab === 'circulars' && (
              <BangladeshCircularTab
                analyses={circulars}
                onRefresh={loadAll}
                onNotify={(m) => {
                  setError(null);
                  setNotice(m);
                }}
                onError={(m) => setError(m)}
              />
            )}

            {/* 7. ANALYTICS & DAILY REPORT */}
            {tab === 'analytics' && analytics && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Jobs Discovered', value: analytics.summary.jobsDiscovered },
                    { label: 'Jobs Saved', value: analytics.summary.jobsSaved },
                    { label: 'Applied via Search', value: analytics.summary.jobsApplied },
                    { label: 'Avg Match Score', value: `${analytics.summary.averageMatchScore}%` },
                  ].map((m) => (
                    <div key={m.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                      <p className="text-xs font-medium text-slate-500">{m.label}</p>
                      <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{m.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h3 className="text-sm font-semibold text-slate-900">Discovered Jobs by Source</h3>
                    <div className="mt-4 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.bySource}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="sourceName" tick={{ fontSize: 12 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                    <h3 className="text-sm font-semibold text-slate-900">Top Skill Demand Trends</h3>
                    <div className="mt-4 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.skillDemandTrends}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="skill" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={55} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        <AddToTrackerModal
          open={Boolean(trackerModalJob)}
          job={trackerModalJob?.job ?? null}
          savedJobId={trackerModalJob?.savedJobId ?? null}
          onClose={() => setTrackerModalJob(null)}
          onCreated={async () => {
            invalidateCache('applications_list');
            invalidateCache('dashboard_summary');
            setNotice('Job added to your Application Tracker!');
            await loadAll();
          }}
          onError={(m) => setError(m)}
        />
      </div>
    </AppShell>
  );
}
