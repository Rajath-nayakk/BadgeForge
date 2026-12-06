import type { GitHubProfileAnalytics } from '../shared/types';

export interface EnvBindings {
  DB?: D1Database;
  GITHUB_TOKEN?: string;
}

interface MemoryRateEntry {
  windowStart: number;
  count: number;
}

interface MemoryCacheEntry {
  expiresAt: number;
  payload: GitHubProfileAnalytics;
}

const memoryRateMap = new Map<string, MemoryRateEntry>();
const memoryProfileCache = new Map<string, MemoryCacheEntry>();

export async function checkRateLimit(
  env: EnvBindings,
  clientKey: string,
  maxRequests = 60,
  windowSeconds = 60,
): Promise<{ allowed: boolean; remaining: number; resetAtEpoch: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = nowSec - (nowSec % windowSeconds);
  const resetAtEpoch = windowStart + windowSeconds;

  if (env.DB) {
    try {
      const existing = await env.DB.prepare(
        'SELECT window_start, request_count FROM rate_limits WHERE client_key = ?',
      )
        .bind(clientKey)
        .first<{ window_start: number; request_count: number }>();

      if (!existing || existing.window_start < windowStart) {
        await env.DB.prepare(
          'INSERT INTO rate_limits (client_key, window_start, request_count) VALUES (?, ?, 1) ON CONFLICT(client_key) DO UPDATE SET window_start = excluded.window_start, request_count = 1',
        )
          .bind(clientKey, windowStart)
          .run();
        return { allowed: true, remaining: maxRequests - 1, resetAtEpoch };
      }

      if (existing.request_count >= maxRequests) {
        return { allowed: false, remaining: 0, resetAtEpoch };
      }

      const nextCount = existing.request_count + 1;
      await env.DB.prepare('UPDATE rate_limits SET request_count = ? WHERE client_key = ?')
        .bind(nextCount, clientKey)
        .run();
      return { allowed: true, remaining: Math.max(0, maxRequests - nextCount), resetAtEpoch };
    } catch {
      // Fall through cleanly to memory limiter if D1 is unreachable locally
    }
  }

  const prev = memoryRateMap.get(clientKey);
  if (!prev || prev.windowStart < windowStart) {
    memoryRateMap.set(clientKey, { windowStart, count: 1 });
    return { allowed: true, remaining: maxRequests - 1, resetAtEpoch };
  }
  if (prev.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAtEpoch };
  }
  prev.count += 1;
  return { allowed: true, remaining: Math.max(0, maxRequests - prev.count), resetAtEpoch };
}

export async function getCachedProfile(
  env: EnvBindings,
  username: string,
  allowStale = false,
): Promise<GitHubProfileAnalytics | null> {
  const key = username.toLowerCase();
  const nowSec = Math.floor(Date.now() / 1000);

  if (env.DB) {
    try {
      const row = await env.DB.prepare(
        'SELECT payload_json, expires_at FROM profile_cache WHERE username = ?',
      )
        .bind(key)
        .first<{ payload_json: string; expires_at: number }>();
      if (row && (allowStale || row.expires_at > nowSec)) {
        const parsed = JSON.parse(row.payload_json) as GitHubProfileAnalytics;
        return { ...parsed, cached: true };
      }
    } catch {
      // Ignore cache read error and fall back to memory/live fetch
    }
  }

  const mem = memoryProfileCache.get(key);
  if (mem && (allowStale || mem.expiresAt > nowSec)) {
    return { ...mem.payload, cached: true };
  }
  return null;
}

export async function expireCachedProfileForTest(username: string): Promise<void> {
  const key = username.toLowerCase();
  const existing = memoryProfileCache.get(key);
  if (existing) {
    memoryProfileCache.set(key, { expiresAt: 0, payload: existing.payload });
  }
}

export async function setCachedProfile(
  env: EnvBindings,
  username: string,
  payload: GitHubProfileAnalytics,
  ttlSeconds = 600,
): Promise<void> {
  const key = username.toLowerCase();
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = nowSec + ttlSeconds;

  if (memoryProfileCache.size > 200) {
    const oldest = memoryProfileCache.keys().next().value;
    if (oldest) memoryProfileCache.delete(oldest);
  }
  memoryProfileCache.set(key, { expiresAt, payload });

  if (env.DB) {
    try {
      await env.DB.prepare(
        'INSERT INTO profile_cache (username, payload_json, fetched_at, expires_at) VALUES (?, ?, ?, ?) ON CONFLICT(username) DO UPDATE SET payload_json = excluded.payload_json, fetched_at = excluded.fetched_at, expires_at = excluded.expires_at',
      )
        .bind(key, JSON.stringify(payload), payload.fetchedAt, expiresAt)
        .run();
    } catch {
      // Non-fatal cache write failure
    }
  }
}

export function clearMemoryCachesForTest(): void {
  memoryRateMap.clear();
  memoryProfileCache.clear();
}
