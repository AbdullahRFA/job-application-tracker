'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

export function TopLoadingBar({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      role="progressbar"
      aria-label="Loading"
      className="fixed top-0 left-0 right-0 z-50 h-0.5 overflow-hidden bg-indigo-100"
    >
      <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500 animate-progress-slide" />
    </div>
  );
}

export function LoadingSpinnerCard({
  label = 'Loading data...',
}: {
  label?: string;
}) {
  return (
    <div className="animate-fade-in flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white/90 p-10 text-center shadow-xs">
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}

export function ButtonSpinner({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
}
