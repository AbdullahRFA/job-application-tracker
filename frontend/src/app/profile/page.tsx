'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  ArrowRight,
  BellRing,
  Briefcase,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { TrackerPreferencesSelector } from '@/components/TrackerPreferencesSelector';
import { useAuth } from '@/context/AuthContext';
import { api, getApiErrorMessage } from '@/lib/api';
import { resizeAvatarFile } from '@/lib/image';
import { getEnabledTrackers } from '@/lib/trackers';
import { ShareCategory, ShareConnectionItem } from '@/types';

const LocationPickerMap = dynamic(() => import('@/components/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500">
      Loading OpenStreetMap...
    </div>
  ),
});

type LeadUnit = 'minutes' | 'hours' | 'days';

function minutesToLeadParts(totalMinutes: number): { value: number; unit: LeadUnit } {
  if (totalMinutes > 0 && totalMinutes % 1440 === 0) {
    return { value: totalMinutes / 1440, unit: 'days' };
  }
  if (totalMinutes > 0 && totalMinutes % 60 === 0) {
    return { value: totalMinutes / 60, unit: 'hours' };
  }
  return { value: Math.max(1, totalMinutes), unit: 'minutes' };
}

function leadPartsToMinutes(value: number, unit: LeadUnit): number {
  const safeVal = Math.max(1, Math.floor(value) || 1);
  if (unit === 'days') return safeVal * 1440;
  if (unit === 'hours') return safeVal * 60;
  return safeVal;
}

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();

  // LinkedIn-style profile fields
  const [name, setName] = useState(user?.name || '');
  const [headline, setHeadline] = useState(user?.headline || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl || '');
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolioUrl || '');
  const [experienceSummary, setExperienceSummary] = useState(user?.experienceSummary || '');
  const [skills, setSkills] = useState<string[]>(user?.skills || []);
  const [skillInput, setSkillInput] = useState('');

  // Location (Leaflet + OpenStreetMap)
  const [locationName, setLocationName] = useState(user?.locationName || '');
  const [locationLat, setLocationLat] = useState<number | null>(user?.locationLat ?? null);
  const [locationLng, setLocationLng] = useState<number | null>(user?.locationLng ?? null);

  // Reminder & privacy
  const [emailRemindersOptIn, setEmailRemindersOptIn] = useState(user?.emailRemindersOptIn || false);
  const initialLead = minutesToLeadParts(user?.reminderLeadMinutes ?? 2880);
  const [leadValue, setLeadValue] = useState<number>(initialLead.value);
  const [leadUnit, setLeadUnit] = useState<LeadUnit>(initialLead.unit);
  const [aiOptIn, setAiOptIn] = useState(user?.aiOptIn || false);
  const [enabledTrackers, setEnabledTrackers] = useState<ShareCategory[]>(() =>
    getEnabledTrackers(user)
  );
  const [savingTrackers, setSavingTrackers] = useState(false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingReminder, setTestingReminder] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sharedWithMe, setSharedWithMe] = useState<ShareConnectionItem[]>([]);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user?.enabledTrackers && user.enabledTrackers.length > 0) {
      setEnabledTrackers(user.enabledTrackers);
    }
  }, [user?.enabledTrackers]);

  const handleSaveTrackers = async () => {
    setSavingTrackers(true);
    setMessage(null);
    setError(null);
    try {
      const res = await api.patch('/auth/me', { enabledTrackers });
      setUser(res.data.data.user);
      setMessage('Workspace tracker preferences updated.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSavingTrackers(false);
    }
  };

  useEffect(() => {
    api
      .get('/shares/with-me')
      .then((res) => setSharedWithMe(res.data.data.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setHeadline(user.headline || '');
      setBio(user.bio || '');
      setPhone(user.phone || '');
      setLinkedinUrl(user.linkedinUrl || '');
      setGithubUrl(user.githubUrl || '');
      setPortfolioUrl(user.portfolioUrl || '');
      setExperienceSummary(user.experienceSummary || '');
      setSkills(user.skills || []);
      setLocationName(user.locationName || '');
      setLocationLat(user.locationLat ?? null);
      setLocationLng(user.locationLng ?? null);
      setEmailRemindersOptIn(user.emailRemindersOptIn);
      const parts = minutesToLeadParts(user.reminderLeadMinutes ?? 2880);
      setLeadValue(parts.value);
      setLeadUnit(parts.unit);
      setAiOptIn(user.aiOptIn);
    }
  }, [user]);

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setError(null);
    setMessage(null);
    try {
      const resized = await resizeAvatarFile(file, 400);
      const res = await api.post('/auth/me/avatar', resized);
      setUser(res.data.data.user);
      setMessage('Profile picture resized (400x400) and uploaded to Supabase Storage!');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to upload profile picture'));
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (!skills.includes(trimmed) && skills.length < 30) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setSkillInput('');
  };

  const handleRemoveSkill = (skill: string) => {
    setSkills((prev) => prev.filter((s) => s !== skill));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    const reminderLeadMinutes = leadPartsToMinutes(leadValue, leadUnit);
    try {
      const res = await api.patch('/auth/me', {
        name,
        headline: headline.trim() || null,
        bio: bio.trim() || null,
        phone: phone.trim() || null,
        skills,
        linkedinUrl: linkedinUrl.trim() || null,
        githubUrl: githubUrl.trim() || null,
        portfolioUrl: portfolioUrl.trim() || null,
        experienceSummary: experienceSummary.trim() || null,
        locationName: locationName.trim() || null,
        locationLat,
        locationLng,
        emailRemindersOptIn,
        reminderLeadMinutes,
        aiOptIn,
        enabledTrackers,
      });
      setUser(res.data.data.user);
      setEditingProfile(false);
      setMessage('Profile, location & reminder preferences saved.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTestReminder = async () => {
    setTestingReminder(true);
    setMessage(null);
    setError(null);
    try {
      const res = await api.post('/reminders/test-mine');
      setMessage(res.data.message);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to send test reminder'));
    } finally {
      setTestingReminder(false);
    }
  };

  const handleExportData = async () => {
    try {
      const res = await api.get('/auth/me/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'my-job-tracker-data.json');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export personal data'));
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        'Are you sure you want to delete your account? Your data will be scheduled for permanent purge within 30 days.'
      )
    ) {
      return;
    }
    try {
      await api.delete('/auth/me');
      await logout('Your account has been scheduled for deletion.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete account'));
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {message && (
          <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        {/* LinkedIn-Style Profile Showcase Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="h-32 bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500" />
          <div className="px-6 pb-6">
            <div className="flex flex-wrap items-end justify-between gap-4 -mt-12">
              <div className="relative">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-md bg-white"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-indigo-100 text-2xl font-bold text-indigo-700 shadow-md">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                )}

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  title="Upload & auto-resize profile picture"
                  className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setEditingProfile((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-4 w-4" />
                {editingProfile ? 'Hide Edit Form' : 'Edit Profile'}
              </button>
            </div>

            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">{user?.name}</h1>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {user?.role.replace('_', ' ')}
                </span>
                {uploadingAvatar && (
                  <span className="text-xs font-medium text-indigo-600">
                    Resizing &amp; uploading photo...
                  </span>
                )}
              </div>

              <p className="mt-1 text-base text-slate-700">
                {user?.headline || 'Add a professional headline (e.g., Full-Stack Software Engineer)'}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {user?.email}
                </span>
                {user?.locationName && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                    {user.locationName}
                  </span>
                )}
                {user?.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {user.phone}
                  </span>
                )}
              </div>

              {(user?.linkedinUrl || user?.githubUrl || user?.portfolioUrl) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {user.linkedinUrl && (
                    <a
                      href={user.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      LinkedIn
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {user.githubUrl && (
                    <a
                      href={user.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                    >
                      GitHub
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {user.portfolioUrl && (
                    <a
                      href={user.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Globe className="h-3 w-3" />
                      Portfolio
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {user?.bio && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">About</h2>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {user.bio}
                </p>
              </div>
            )}

            {user?.skills && user.skills.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Skills</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {user.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {user?.experienceSummary && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <Briefcase className="h-3.5 w-3.5" />
                  Experience &amp; Education
                </h2>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {user.experienceSummary}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Edit Profile Pop-up Modal (shown when editingProfile is true) */}
        {editingProfile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-modal-title"
          onClick={() => setEditingProfile(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto"
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 id="edit-profile-modal-title" className="text-lg font-semibold text-slate-900">
                Edit LinkedIn Profile, Location &amp; Preferences
              </h2>
              <button
                type="button"
                aria-label="Close edit profile modal"
                onClick={() => setEditingProfile(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                Phone Number
              </label>
              <input
                id="phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="headline" className="block text-sm font-medium text-slate-700">
              Headline
            </label>
            <input
              id="headline"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g., Full-Stack Software Engineer | TypeScript, React, Node.js"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-slate-700">
              About / Summary
            </label>
            <textarea
              id="bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a brief LinkedIn-style summary about your background and career goals..."
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="experienceSummary" className="block text-sm font-medium text-slate-700">
              Experience &amp; Education
            </label>
            <textarea
              id="experienceSummary"
              rows={3}
              value={experienceSummary}
              onChange={(e) => setExperienceSummary(e.target.value)}
              placeholder="e.g., Software Engineer at Acme (2024–Present) • B.Sc. in CSE"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="skillInput" className="block text-sm font-medium text-slate-700">
              Skills
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="skillInput"
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add a skill (e.g., TypeScript) and press Enter"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
            {skills.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                  >
                    {skill}
                    <button
                      type="button"
                      aria-label={`Remove ${skill}`}
                      onClick={() => handleRemoveSkill(skill)}
                      className="rounded-full p-0.5 hover:bg-indigo-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="linkedinUrl" className="block text-sm font-medium text-slate-700">
                LinkedIn URL
              </label>
              <input
                id="linkedinUrl"
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="githubUrl" className="block text-sm font-medium text-slate-700">
                GitHub URL
              </label>
              <input
                id="githubUrl"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="portfolioUrl" className="block text-sm font-medium text-slate-700">
                Portfolio URL
              </label>
              <input
                id="portfolioUrl"
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Leaflet + OpenStreetMap Location Picker */}
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <label className="block text-sm font-semibold text-slate-900">
              Current Location (OpenStreetMap)
            </label>
            <LocationPickerMap
              locationName={locationName}
              lat={locationLat}
              lng={locationLng}
              onChange={(next) => {
                setLocationName(next.locationName);
                setLocationLat(next.lat);
                setLocationLng(next.lng);
              }}
            />
          </div>

          {/* Email Reminders & AI Opt-in */}
          <div className="space-y-4 border-t border-slate-100 pt-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={emailRemindersOptIn}
                onChange={(e) => setEmailRemindersOptIn(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">Email deadline reminders</p>
                <p className="text-xs text-slate-500">
                  Opt in to receive email reminders before any active job application deadline.
                </p>
              </div>
            </label>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <BellRing className="h-4 w-4 text-indigo-600" />
                <span>Notify me before deadline</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  id="leadValue"
                  type="number"
                  min={1}
                  max={leadUnit === 'days' ? 30 : leadUnit === 'hours' ? 720 : 43200}
                  value={leadValue}
                  onChange={(e) => setLeadValue(Math.max(1, Number(e.target.value) || 1))}
                  aria-label="Reminder time amount"
                  className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
                <select
                  id="leadUnit"
                  value={leadUnit}
                  onChange={(e) => setLeadUnit(e.target.value as LeadUnit)}
                  aria-label="Reminder time unit"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                </select>
                <span className="text-xs text-slate-600">before each application deadline</span>
              </div>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={aiOptIn}
                onChange={(e) => setAiOptIn(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">Future AI / RAG Assistant Opt-In</p>
                <p className="text-xs text-slate-500">
                  Allow the upcoming Phase 2 AI module to index your non-private application data.
                </p>
              </div>
            </label>
          </div>

          <div className="flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={testingReminder}
              onClick={handleTestReminder}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {testingReminder ? 'Sending...' : 'Send Test Reminder'}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Profile & Preferences'}
              </button>
            </div>
          </div>
          </form>
        </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Workspace Trackers &amp; Purpose</h2>
              <p className="text-xs text-slate-500">
                Choose which job, thesis, or PhD trackers appear in your navigation, dashboard, and category cards.
              </p>
            </div>
            <button
              type="button"
              disabled={savingTrackers}
              onClick={handleSaveTrackers}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingTrackers ? 'Saving...' : 'Save Trackers'}
            </button>
          </div>
          <TrackerPreferencesSelector selected={enabledTrackers} onChange={setEnabledTrackers} />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Users className="h-4 w-4 text-indigo-600" />
              Shared With Me
            </h2>
            <Link href="/shared-with-me" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </div>

          {sharedWithMe.length === 0 ? (
            <p className="text-sm text-slate-500">
              No one has shared their application page with you yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {sharedWithMe.map((conn) => (
                <Link
                  key={conn.id}
                  href={`/shared/${conn.shareLink.token}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {conn.owner.avatarUrl ? (
                      <img
                        src={conn.owner.avatarUrl}
                        alt={conn.owner.name}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                        {conn.owner.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{conn.owner.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {conn.shareLink.permission === 'EDIT' ? 'Editor Access' : 'Viewer Access'} •{' '}
                        {conn.shareLink.title || (conn.shareLink.scope === 'ALL' ? 'All Applications' : 'Selected')}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600" />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Personal Data &amp; Account Deletion</h2>
          <p className="text-sm text-slate-600">
            Export a full copy of your profile, job applications, and activity history, or request
            account deletion (purged within 30 days).
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export My Data (JSON)
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              Delete Account
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
