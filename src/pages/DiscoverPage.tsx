import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Filter, Search, Star } from 'lucide-react';
import { getOssOpportunities } from '../client/api';
import type { OssDiscoverResponse } from '../shared/types';

export function DiscoverPage() {
  const [label, setLabel] = useState('good first issue');
  const [language, setLanguage] = useState('TypeScript');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<OssDiscoverResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadIssues = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setError(null);
      try {
        const res = await getOssOpportunities({
          label,
          language,
          category,
          q: query,
          page: targetPage,
          perPage: 10,
        });
        setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to query open-source issues.');
      } finally {
        setLoading(false);
      }
    },
    [category, label, language, page, query],
  );

  useEffect(() => {
    void loadIssues(page);
  }, [loadIssues, page]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void loadIssues(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Search className="h-6 w-6 text-cyan-400" aria-hidden="true" />
          Open-Source Opportunity Finder
        </h1>
        <p className="text-sm bf-muted mt-1">
          Discover unassigned open issues matching your skills. Read repository guidelines before opening a PR.
        </p>
      </div>

      <form
        onSubmit={handleFilterSubmit}
        className="rounded-2xl bf-card p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs"
      >
        <div>
          <label htmlFor="oss-label" className="block bf-muted mb-1 font-medium">
            Issue Label
          </label>
          <select
            id="oss-label"
            value={label}
            onChange={(e) => {
              setLabel(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg bf-elevated px-3 py-2"
          >
            <option value="good first issue">good first issue</option>
            <option value="help wanted">help wanted</option>
            <option value="bug">bug</option>
            <option value="documentation">documentation</option>
          </select>
        </div>

        <div>
          <label htmlFor="oss-language" className="block bf-muted mb-1 font-medium">
            Language
          </label>
          <select
            id="oss-language"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg bf-elevated px-3 py-2"
          >
            <option value="all">All Languages</option>
            <option value="TypeScript">TypeScript</option>
            <option value="Python">Python</option>
            <option value="Java">Java</option>
            <option value="JavaScript">JavaScript</option>
            <option value="Go">Go</option>
            <option value="Rust">Rust</option>
          </select>
        </div>

        <div>
          <label htmlFor="oss-category" className="block bf-muted mb-1 font-medium">
            Focus Area
          </label>
          <select
            id="oss-category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg bf-elevated px-3 py-2"
          >
            <option value="all">All Categories</option>
            <option value="testing">Testing</option>
            <option value="bug">Bug Fixes</option>
            <option value="documentation">Documentation</option>
            <option value="accessibility">Accessibility</option>
            <option value="security">Security</option>
          </select>
        </div>

        <div>
          <label htmlFor="oss-query" className="block bf-muted mb-1 font-medium">
            Keyword
          </label>
          <input
            id="oss-query"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. vitest, cli, parser"
            className="w-full rounded-lg bf-elevated px-3 py-2"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Find Issues
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bf-card" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <div className="rounded-2xl bf-card p-8 text-center text-sm bf-muted">
          No open unassigned issues matched your filters. Try broadening the language or focus area.
        </div>
      ) : (
        <div className="space-y-3">
          {data?.items.map((item) => (
            <article key={item.id} className="rounded-xl bf-card p-5 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-cyan-400">
                    {item.repo} #{item.issueNumber}
                  </span>
                  <h2 className="text-base font-semibold mt-0.5">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-cyan-300 inline-flex items-center gap-1.5"
                    >
                      {item.title}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </h2>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono bf-muted">
                  {item.repoStars !== null && (
                    <span className="inline-flex items-center gap-1 rounded-md bf-elevated px-2 py-1">
                      <Star className="h-3 w-3 text-amber-400" aria-hidden="true" />
                      {item.repoStars}
                    </span>
                  )}
                  {item.license && (
                    <span className="rounded-md bf-elevated px-2 py-1">{item.license}</span>
                  )}
                </div>
              </div>

              {item.excerpt && <p className="text-xs bf-muted line-clamp-2">{item.excerpt}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                <div className="flex flex-wrap gap-1.5">
                  {item.labels.slice(0, 4).map((l) => (
                    <span
                      key={l}
                      className="rounded-full bf-elevated px-2 py-0.5 font-medium"
                    >
                      {l}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-3 bf-muted">
                  <span>{item.comments} comments</span>
                  <a
                    href={item.contributingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:underline"
                  >
                    Contributing Guide
                  </a>
                </div>
              </div>
            </article>
          ))}

          {data && (
            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="bf-muted">Showing page {data.page}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg bf-card px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!data.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg bf-card px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
