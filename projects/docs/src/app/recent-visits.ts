/** A search result the reader opened, saved in the browser to list it again later. */
export interface RecentVisit {
  url: string;
  title: string;
  excerpt: string;
}

const STORAGE_KEY = 'docs-search-recent';
const MAX_VISITS = 5;

/** The saved visits, newest first. Empty when the browser asks not to be tracked. */
export function readRecentVisits(): RecentVisit[] {
  if (navigator.doNotTrack === '1') {
    return [];
  }
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(isRecentVisit) : [];
  } catch {
    // Storage can be unavailable, for example in private browsing.
    return [];
  }
}

/** Saves a visit as the newest one, replacing an earlier visit to the same URL. */
export function saveRecentVisit({ url, title, excerpt }: RecentVisit): void {
  if (navigator.doNotTrack === '1') {
    return;
  }
  const others = readRecentVisits().filter((visit) => visit.url !== url);
  const visits = [{ url, title, excerpt }, ...others].slice(0, MAX_VISITS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visits));
  } catch {
    // Storage can be unavailable, for example in private browsing.
  }
}

export function clearRecentVisits(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable, for example in private browsing.
  }
}

function isRecentVisit(value: unknown): value is RecentVisit {
  const visit = value as Partial<Record<keyof RecentVisit, unknown>> | null;
  return (
    typeof visit?.url === 'string' &&
    // Only links within this site.
    /^\/(?!\/)/.test(visit.url) &&
    typeof visit.title === 'string' &&
    typeof visit.excerpt === 'string'
  );
}
