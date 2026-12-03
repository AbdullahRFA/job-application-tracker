'use client';

import React from 'react';
import { ALL_TRACKER_KEYS, TRACKER_OPTIONS } from '@/lib/trackers';
import { ShareCategory } from '@/types';

interface Props {
  selected: ShareCategory[];
  onChange: (next: ShareCategory[]) => void;
  compact?: boolean;
}

export function TrackerPreferencesSelector({ selected, onChange, compact = false }: Props) {
  const allSelected = selected.length === ALL_TRACKER_KEYS.length;

  const toggleTracker = (key: ShareCategory) => {
    if (selected.includes(key)) {
      if (selected.length <= 1) return; // Require at least 1 tracker
      onChange(selected.filter((k) => k !== key));
    } else {
      onChange([...selected, key]);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-slate-800">
            What will you use JobTrack for?
          </p>
          <p className="text-xs text-slate-500">
            Select 1, a few, or all trackers. Unselected sections stay hidden to keep your workspace clean.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
            {selected.length}/{ALL_TRACKER_KEYS.length} selected
          </span>
          <button
            type="button"
            onClick={() => onChange(allSelected ? [ALL_TRACKER_KEYS[0]] : [...ALL_TRACKER_KEYS])}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {allSelected ? 'Only Technical' : 'Select All'}
          </button>
        </div>
      </div>

      <div className={`grid gap-2 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {TRACKER_OPTIONS.map((opt) => {
          const checked = selected.includes(opt.key);
          const isOnlyOne = checked && selected.length === 1;

          return (
            <label
              key={opt.key}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                checked
                  ? 'border-indigo-400 bg-indigo-50/60'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={isOnlyOne}
                onChange={() => toggleTracker(opt.key)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">{opt.label}</p>
                {!compact && (
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{opt.description}</p>
                )}
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
