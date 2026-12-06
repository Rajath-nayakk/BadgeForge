import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  ExternalLink,
  GitPullRequest,
  MessageSquare,
  Send,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import { useAppContext } from '../client/AppContext';
import {
  getLeaderboard,
  getShowcaseRepos,
  optInLeaderboard,
  submitShowcaseRepo,
} from '../client/api';
import { parseOwnerRepoInput } from '../server/validation';
import type { LeaderboardEntry, ShowcaseRepo } from '../shared/types';

export function CommunityPage() {
  const { loadProfile } = useAppContext();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'leaderboard' | 'showcase' | 'discussions'>('leaderboard');

  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [lbLoading, setLbLoading] = useState(true);
  const [lbError, setLbError] = useState<string | null>(null);
  const [optInUsername, setOptInUsername] = useState('');
  const [optInBusy, setOptInBusy] = useState(false);
  const [optInMessage, setOptInMessage] = useState<string | null>(null);

  const [showcase, setShowcase] = useState<ShowcaseRepo[]>([]);
  const [scLoading, setScLoading] = useState(true);
  const [scError, setScError] = useState<string | null>(null);
  const [onlySeekingHelp, setOnlySeekingHelp] = useState(false);
  const [repoInput, setRepoInput] = useState('');
  const [collabNote, setCollabNote] = useState('');
  const [seekingHelp, setSeekingHelp] = useState(true);
  const [scBusy, setScBusy] = useState(false);
  const [scMessage, setScMessage] = useState<string | null>(null);

  const fetchCommunityData = useCallback(async () => {
    setLbLoading(true);
    setScLoading(true);
    try {
      const [lbRes, scRes] = await Promise.all([getLeaderboard(), getShowcaseRepos()]);
      setEntries(lbRes.entries);
      setShowcase(scRes.items);
      setLbError(null);
      setScError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load community data.';
      setLbError(msg);
      setScError(msg);
    } finally {
      setLbLoading(false);
      setScLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCommunityData();
  }, [fetchCommunityData]);

  const handleOptIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = optInUsername.trim().replace(/^@/, '');
    if (!cleaned) {
      setLbError('Enter a valid GitHub username to opt in.');
      return;
    }

    setOptInBusy(true);
    setLbError(null);
    setOptInMessage(null);
    try {
      const res = await optInLeaderboard(cleaned);
      setOptInMessage(`Updated leaderboard entry for @${res.entry.username}.`);
      setOptInUsername('');
      const refreshed = await getLeaderboard();
      setEntries(refreshed.entries);
    } catch (err) {
      setLbError(err instanceof Error ? err.message : 'Opt-in failed.');
    } finally {
      setOptInBusy(false);
    }
  };

  const handleShowcaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseOwnerRepoInput(repoInput);
    if (!parsed) {
      setScError('Enter a valid public GitHub repository as owner/repo.');
      return;
    }

    setScBusy(true);
    setScError(null);
    setScMessage(null);
    try {
      const res = await submitShowcaseRepo({
        repo: `${parsed.owner}/${parsed.repo}`,
        seekingHelp,
        collabNote: collabNote.trim(),
      });
      setScMessage(`Added ${res.item.fullName} to the showcase board.`);
      setRepoInput('');
      setCollabNote('');
      const refreshed = await getShowcaseRepos();
      setShowcase(refreshed.items);
    } catch (err) {
      setScError(err instanceof Error ? err.message : 'Repository submission failed.');
    } finally {
      setScBusy(false);
    }
  };

  const handleInspectDeveloper = (username: string) => {
    void loadProfile(username);
    navigate('/');
  };

  const filteredShowcase = onlySeekingHelp ? showcase.filter((item) => item.seekingHelp) : showcase;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Users className="h-6 w-6 text-cyan-400" aria-hidden="true" />
          Community & Collaboration Hub
        </h1>
        <p className="text-sm bf-muted mt-1">
          Opt-in developer leaderboard, collaborator board, and project-level GitHub Discussions.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Community sections">
        {(
          [
            ['leaderboard', 'Opt-In Leaderboard', Trophy],
            ['showcase', 'Repo Showcase & Collab', GitPullRequest],
            ['discussions', 'GitHub Discussions', MessageSquare],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer ${
              tab === id
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                : 'bf-card hover:border-cyan-500/30'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'leaderboard' && (
        <div className="space-y-4">
          <section className="rounded-2xl bf-card p-5 space-y-3">
            <h2 className="text-base font-semibold">Join the Opt-In Developer Leaderboard</h2>
            <p className="text-xs bf-muted">
              Only explicitly submitted public GitHub usernames appear here. Counts reflect
              estimated eligible badges from public GitHub API activity.
            </p>
            <form onSubmit={handleOptIn} className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="lb-username" className="sr-only">
                GitHub username to add to leaderboard
              </label>
              <input
                id="lb-username"
                type="text"
                value={optInUsername}
                onChange={(e) => setOptInUsername(e.target.value)}
                placeholder="Enter GitHub username (e.g. Rajath-nayakk)"
                className="flex-1 rounded-lg bf-elevated px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
              <button
                type="submit"
                disabled={optInBusy}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 transition cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {optInBusy ? 'Syncing…' : 'Opt In / Refresh'}
              </button>
            </form>
            {optInMessage && (
              <p className="text-xs text-emerald-300" role="status">
                {optInMessage}
              </p>
            )}
            {lbError && (
              <p className="text-xs text-rose-300" role="alert">
                {lbError}
              </p>
            )}
          </section>

          <section className="rounded-2xl bf-card overflow-hidden">
            {lbLoading ? (
              <div className="p-6 text-sm bf-muted">Loading leaderboard…</div>
            ) : entries.length === 0 ? (
              <div className="p-8 text-center text-sm bf-muted">
                No developers have opted in yet. Add a public GitHub username above to start the
                board.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b bf-border text-xs bf-muted">
                    <tr>
                      <th className="px-4 py-3 font-medium">Rank</th>
                      <th className="px-4 py-3 font-medium">Developer</th>
                      <th className="px-4 py-3 font-medium">Est. Badges</th>
                      <th className="px-4 py-3 font-medium">Merged PRs</th>
                      <th className="px-4 py-3 font-medium">Total Stars</th>
                      <th className="px-4 py-3 font-medium">Public Repos</th>
                      <th className="px-4 py-3 font-medium">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y bf-border">
                    {entries.map((entry, idx) => (
                      <tr key={entry.username} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-semibold tabular-nums">#{idx + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {entry.avatarUrl && (
                              <img
                                src={entry.avatarUrl}
                                alt=""
                                className="h-7 w-7 rounded-full object-cover"
                              />
                            )}
                            <div>
                              <div className="font-medium">{entry.displayName}</div>
                              <div className="text-xs bf-muted">@{entry.username}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <span className="inline-flex items-center gap-1 rounded-md bg-cyan-500/10 px-2 py-0.5 text-xs text-cyan-300">
                            <Award className="h-3 w-3" aria-hidden="true" />
                            {entry.estimatedBadgesCount}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums">{entry.mergedPrs}</td>
                        <td className="px-4 py-3 tabular-nums">{entry.totalStars}</td>
                        <td className="px-4 py-3 tabular-nums">{entry.publicRepos}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleInspectDeveloper(entry.username)}
                            className="rounded-lg bf-elevated px-2.5 py-1 text-xs hover:border-cyan-400/50 transition cursor-pointer"
                          >
                            View Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'showcase' && (
        <div className="space-y-4">
          <section className="rounded-2xl bf-card p-5 space-y-3">
            <h2 className="text-base font-semibold">Showcase a Repository or Find Collaborators</h2>
            <form onSubmit={handleShowcaseSubmit} className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label htmlFor="showcase-repo" className="block text-xs bf-muted mb-1">
                  Repository (owner/repo)
                </label>
                <input
                  id="showcase-repo"
                  type="text"
                  value={repoInput}
                  onChange={(e) => setRepoInput(e.target.value)}
                  placeholder="Rajath-nayakk/BadgeForge"
                  className="w-full rounded-lg bf-elevated px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="showcase-note" className="block text-xs bf-muted mb-1">
                  Collaboration Note (optional)
                </label>
                <input
                  id="showcase-note"
                  type="text"
                  value={collabNote}
                  onChange={(e) => setCollabNote(e.target.value)}
                  placeholder="Looking for E2E test and docs co-authors"
                  className="w-full rounded-lg bf-elevated px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={seekingHelp}
                    onChange={(e) => setSeekingHelp(e.target.checked)}
                    className="rounded"
                  />
                  Seeking contributors / co-authors (Pair Extraordinaire friendly)
                </label>
                <button
                  type="submit"
                  disabled={scBusy}
                  className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 transition cursor-pointer"
                >
                  {scBusy ? 'Submitting…' : 'Submit Repository'}
                </button>
              </div>
            </form>
            {scMessage && (
              <p className="text-xs text-emerald-300" role="status">
                {scMessage}
              </p>
            )}
            {scError && (
              <p className="text-xs text-rose-300" role="alert">
                {scError}
              </p>
            )}
          </section>

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Showcased Repositories ({filteredShowcase.length})
            </h2>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={onlySeekingHelp}
                onChange={(e) => setOnlySeekingHelp(e.target.checked)}
              />
              Only show repos seeking collaborators
            </label>
          </div>

          {scLoading ? (
            <div className="rounded-xl bf-card p-6 text-sm bf-muted">Loading showcase…</div>
          ) : filteredShowcase.length === 0 ? (
            <div className="rounded-xl bf-card p-8 text-center text-sm bf-muted">
              No repositories match this filter yet.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredShowcase.map((item) => (
                <article key={item.fullName} className="rounded-2xl bf-card p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={`https://github.com/${item.fullName}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold hover:text-cyan-400 inline-flex items-center gap-1"
                    >
                      {item.fullName}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    {item.seekingHelp && (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] text-emerald-300">
                        Seeking Collaborators
                      </span>
                    )}
                  </div>
                  <p className="text-xs bf-muted">
                    {item.description || 'Public GitHub repository'}
                  </p>
                  {item.collabNote && (
                    <p className="text-xs rounded-lg bf-elevated p-2.5">{item.collabNote}</p>
                  )}
                  <div className="flex items-center gap-4 text-xs bf-muted pt-1">
                    {item.language && <span>{item.language}</span>}
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      {item.stars}
                    </span>
                    {item.healthScore > 0 && <span>Health: {item.healthScore}/100</span>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'discussions' && (
        <section className="grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl bf-card p-5 space-y-3">
            <h2 className="text-base font-semibold">BadgeForge Project Discussions</h2>
            <p className="text-sm bf-muted leading-relaxed">
              Ask technical questions, propose new achievement data updates, or share open-source
              collaboration threads inside BadgeForge Discussions.
            </p>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              Important accuracy note: Project-level GitHub Discussions with Q&amp;A accepted
              answers count toward Galaxy Brain. Threads inside{' '}
              <code>github.com/orgs/community</code> do not qualify.
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="https://github.com/Rajath-nayakk/BadgeForge/discussions"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition"
              >
                Open Discussions
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/Rajath-nayakk/BadgeForge/discussions/new?category=q-a"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bf-elevated px-4 py-2 text-xs font-medium hover:border-cyan-400/50 transition"
              >
                Ask a Q&amp;A Question
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="rounded-2xl bf-card p-5 space-y-3">
            <h2 className="text-base font-semibold">Open Source Contribution Checklist</h2>
            <ul className="space-y-2 text-xs bf-muted">
              <li className="rounded-lg bf-elevated p-2.5">
                1. Read <code>CONTRIBUTING.md</code> and existing issues before opening PRs.
              </li>
              <li className="rounded-lg bf-elevated p-2.5">
                2. For Pair Extraordinaire, pair legitimately and include{' '}
                <code>Co-authored-by: Name &lt;email&gt;</code> using verified commit emails.
              </li>
              <li className="rounded-lg bf-elevated p-2.5">
                3. Keep profile contribution visibility enabled if achievements are still indexing.
              </li>
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
