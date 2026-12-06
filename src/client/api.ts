import type {
  GitHubProfileAnalytics,
  LeaderboardEntry,
  OssDiscoverResponse,
  RepoHealthReport,
  ShowcaseRepo,
} from '../shared/types';

export class ApiClientError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  let parsed: unknown = null;
  try {
    parsed = await res.json();
  } catch {
    // Handle non-JSON response gracefully
  }

  if (!res.ok) {
    const errMsg =
      (parsed && typeof parsed === 'object' && 'error' in parsed && typeof parsed.error === 'string'
        ? parsed.error
        : null) || `Request failed (${res.status})`;
    throw new ApiClientError(res.status, errMsg);
  }
  return parsed as T;
}

export async function getProfileAnalytics(
  username: string,
  refresh = false,
): Promise<GitHubProfileAnalytics> {
  const qs = refresh ? '?refresh=1' : '';
  return requestJson<GitHubProfileAnalytics>(
    `/api/profile/${encodeURIComponent(username.trim())}${qs}`,
  );
}

export async function getRepoHealthReport(
  owner: string,
  repo: string,
): Promise<RepoHealthReport> {
  return requestJson<RepoHealthReport>(
    `/api/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/health`,
  );
}

export interface DiscoverParams {
  label?: string;
  language?: string;
  category?: string;
  q?: string;
  page?: number;
  perPage?: number;
}

export async function getOssOpportunities(params: DiscoverParams): Promise<OssDiscoverResponse> {
  const qs = new URLSearchParams();
  if (params.label) qs.set('label', params.label);
  if (params.language) qs.set('language', params.language);
  if (params.category) qs.set('category', params.category);
  if (params.q) qs.set('q', params.q);
  if (params.page) qs.set('page', String(params.page));
  if (params.perPage) qs.set('perPage', String(params.perPage));
  return requestJson<OssDiscoverResponse>(`/api/discover?${qs.toString()}`);
}

export async function getLeaderboard(): Promise<{ entries: LeaderboardEntry[] }> {
  return requestJson<{ entries: LeaderboardEntry[] }>('/api/leaderboard');
}

export async function optInLeaderboard(username: string): Promise<{ entry: LeaderboardEntry }> {
  return requestJson<{ entry: LeaderboardEntry }>('/api/leaderboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
}

export async function getShowcaseRepos(): Promise<{ items: ShowcaseRepo[] }> {
  return requestJson<{ items: ShowcaseRepo[] }>('/api/showcase');
}

export async function submitShowcaseRepo(payload: {
  repo: string;
  seekingHelp: boolean;
  collabNote: string;
}): Promise<{ item: ShowcaseRepo }> {
  return requestJson<{ item: ShowcaseRepo }>('/api/showcase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
