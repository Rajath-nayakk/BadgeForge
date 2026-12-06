import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Award,
  Compass,
  Flame,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAppContext } from '../client/AppContext';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/achievements', label: 'Achievements', icon: Award },
  { to: '/roadmap', label: 'Roadmap', icon: Compass },
  { to: '/discover', label: 'OSS Finder', icon: Search },
  { to: '/analyzer', label: 'Repo Health', icon: ShieldCheck },
  { to: '/community', label: 'Community', icon: Users },
];

export function SidebarLayout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme, analytics, usernameInput, setUsernameInput, loadProfile, loading } =
    useAppContext();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadProfile(usernameInput);
    setMobileOpen(false);
  };

  const navList = (
    <nav aria-label="Primary Navigation" className="space-y-1 px-3 py-4">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive
                ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
                : 'bf-muted hover:bg-slate-800/40 hover:text-cyan-300 border border-transparent'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cyan-500 focus:px-4 focus:py-2 focus:text-slate-950 focus:font-semibold"
      >
        Skip to content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bf-card border-r">
        <div className="flex items-center gap-2.5 px-5 py-5 border-b bf-border">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20">
            <Flame className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">BadgeForge</p>
            <p className="text-[11px] bf-muted">GitHub Growth Engine</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">{navList}</div>

        <div className="p-4 border-t bf-border space-y-3 text-xs">
          {analytics && (
            <div className="bf-elevated rounded-lg p-2.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="bf-muted flex items-center gap-1">
                  <Activity className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  GitHub Quota
                </span>
                <span className="font-mono font-semibold">
                  {analytics.rateLimit.remaining}/{analytics.rateLimit.limit}
                </span>
              </div>
              <p className="text-[11px] bf-muted">
                Source: {analytics.dataSource === 'github-graphql' ? 'GraphQL' : 'REST Public'}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="w-full flex items-center justify-between rounded-lg px-3 py-2 bf-elevated hover:border-cyan-500/40 transition text-xs font-medium"
          >
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header & Drawer */}
      <header className="lg:hidden sticky top-0 z-30 bf-card border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-lg bf-elevated"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="font-bold tracking-tight text-sm flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            BadgeForge
          </span>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="p-2 rounded-lg bf-elevated"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          )}
        </button>
      </header>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[80vw] bf-card h-full flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b bf-border">
              <span className="font-bold">BadgeForge</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg bf-elevated"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navList}</div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <div className="sticky top-0 z-20 hidden lg:flex items-center justify-between gap-4 px-8 py-3.5 bf-card/90 backdrop-blur border-b bf-border">
          <form onSubmit={handleSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <label htmlFor="global-username-search" className="sr-only">
              Search GitHub username
            </label>
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 bf-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="global-username-search"
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Enter GitHub username (e.g. Rajath-nayakk)"
                className="w-full rounded-lg bf-elevated pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-cyan-500 px-3.5 py-1.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition"
            >
              {loading ? 'Loading...' : 'Analyze'}
            </button>
          </form>

          <div className="flex items-center gap-2 text-xs">
            <span className="bf-muted">Quick try:</span>
            {['Rajath-nayakk', 'octocat', 'torvalds'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => void loadProfile(sample)}
                className="rounded-md bf-elevated px-2 py-1 font-mono hover:border-cyan-500/40 transition"
              >
                @{sample}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile search bar */}
        <div className="lg:hidden px-4 py-3 border-b bf-border bf-card">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label htmlFor="mobile-username-search" className="sr-only">
              Search GitHub username
            </label>
            <input
              id="mobile-username-search"
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="GitHub username..."
              className="flex-1 rounded-lg bf-elevated px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-cyan-500 px-3 py-1.5 text-sm font-semibold text-slate-950"
            >
              Go
            </button>
          </form>
        </div>

        <main
          id="main-content"
          className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
