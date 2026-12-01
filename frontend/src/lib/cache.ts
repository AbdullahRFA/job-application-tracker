const memoryCache = new Map<string, unknown>();

export function getCached<T>(key: string): T | null {
  if (memoryCache.has(key)) {
    return memoryCache.get(key) as T;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`jobtrack_cache:${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function setCached<T>(key: string, value: T): void {
  memoryCache.set(key, value);
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`jobtrack_cache:${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
    if (typeof window !== 'undefined') {
      Object.keys(window.sessionStorage)
        .filter((k) => k.startsWith('jobtrack_cache:'))
        .forEach((k) => window.sessionStorage.removeItem(k));
    }
    return;
  }

  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) memoryCache.delete(key);
  }
  if (typeof window !== 'undefined') {
    Object.keys(window.sessionStorage)
      .filter((k) => k.startsWith(`jobtrack_cache:${prefix}`))
      .forEach((k) => window.sessionStorage.removeItem(k));
  }
}
