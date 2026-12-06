-- Initial D1 schema for BadgeForge
CREATE TABLE IF NOT EXISTS profile_cache (
  username TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  client_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS leaderboard_entries (
  username TEXT PRIMARY KEY,
  avatar_url TEXT NOT NULL,
  display_name TEXT,
  public_repos INTEGER NOT NULL DEFAULT 0,
  total_stars INTEGER NOT NULL DEFAULT 0,
  followers INTEGER NOT NULL DEFAULT 0,
  merged_prs INTEGER NOT NULL DEFAULT 0,
  estimated_badges_count INTEGER NOT NULL DEFAULT 0,
  bio TEXT,
  opted_in_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS showcase_repos (
  full_name TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  description TEXT,
  language TEXT,
  stars INTEGER NOT NULL DEFAULT 0,
  health_score INTEGER NOT NULL DEFAULT 0,
  seeking_help INTEGER NOT NULL DEFAULT 0,
  collab_note TEXT,
  submitted_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_stars ON leaderboard_entries(total_stars DESC);
CREATE INDEX IF NOT EXISTS idx_showcase_created ON showcase_repos(created_at DESC);
