'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { ApplicationStatus } from '@/types';

const TERMINAL_STATUSES = new Set<ApplicationStatus>(['OFFER_RECEIVED', 'REJECTED', 'WITHDRAWN']);

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  if (hours > 0) return `${hours}h ${pad(minutes)}m ${pad(seconds)}s`;
  return `${minutes}m ${pad(seconds)}s`;
}

export function CountdownBadge({
  deadline,
  status,
}: {
  deadline: string;
  status: ApplicationStatus;
}) {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (TERMINAL_STATUSES.has(status)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        Closed
      </span>
    );
  }

  const diff = new Date(deadline).getTime() - now;
  if (diff <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        <AlertTriangle className="h-3 w-3" />
        Overdue
      </span>
    );
  }

  const urgent = diff <= 48 * 60 * 60 * 1000;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ${
        urgent ? 'bg-amber-100 text-amber-800' : 'bg-indigo-50 text-indigo-700'
      }`}
    >
      <Clock className="h-3 w-3" />
      {formatDuration(diff)}
    </span>
  );
}
