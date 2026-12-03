'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { api } from '@/lib/api';

const VISITOR_STORAGE_KEY = 'jobtrack_visitor_key';

function getOrCreateVisitorKey(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `${Date.now()}`;
  }
}

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const safePath = pathname || '/';
    const sessionFlag = `jobtrack_visited_${safePath}`;
    try {
      if (window.sessionStorage.getItem(sessionFlag)) return;
      window.sessionStorage.setItem(sessionFlag, '1');
    } catch {
      // Continue if sessionStorage is unavailable
    }

    const visitorKey = getOrCreateVisitorKey();
    api.post('/analytics/visit', { visitorKey, path: safePath }).catch(() => {});
  }, [pathname]);

  return null;
}
