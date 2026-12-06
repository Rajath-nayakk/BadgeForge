import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { evaluateAchievements } from '../engines/achievementTracker';
import { generateDeveloperRoadmap } from '../engines/roadmapGenerator';
import type {
  DeveloperRoadmap,
  EvaluatedAchievement,
  GitHubProfileAnalytics,
} from '../shared/types';
import { getProfileAnalytics } from './api';

type ThemeMode = 'dark' | 'light';

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  usernameInput: string;
  setUsernameInput: (val: string) => void;
  analytics: GitHubProfileAnalytics | null;
  evaluations: EvaluatedAchievement[];
  roadmap: DeveloperRoadmap | null;
  loading: boolean;
  error: string | null;
  loadProfile: (username: string, refresh?: boolean) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEFAULT_USERNAME = 'Rajath-nayakk';

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('badgeforge-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore storage access restriction
    }
    return 'dark';
  });

  const initialUser = useMemo(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qUser = params.get('user')?.trim();
      if (qUser) return qUser;
    } catch {
      // Ignore URL parsing issues
    }
    return DEFAULT_USERNAME;
  }, []);

  const [usernameInput, setUsernameInput] = useState(initialUser);
  const [analytics, setAnalytics] = useState<GitHubProfileAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('badgeforge-theme', theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const loadProfile = useCallback(async (username: string, refresh = false) => {
    const clean = username.trim();
    if (!clean) {
      setError('Enter a GitHub username to analyze.');
      return;
    }

    setLoading(true);
    setError(null);
    setUsernameInput(clean);

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('user', clean);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history restrictions in headless tests
    }

    try {
      const data = await getProfileAnalytics(clean, refresh);
      setAnalytics(data);
    } catch (err) {
      setAnalytics(null);
      setError(err instanceof Error ? err.message : 'Unable to fetch GitHub profile analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile(initialUser);
  }, [initialUser, loadProfile]);

  const evaluations = useMemo(
    () => (analytics ? evaluateAchievements(analytics) : []),
    [analytics],
  );

  const roadmap = useMemo(
    () => (analytics ? generateDeveloperRoadmap(analytics, evaluations) : null),
    [analytics, evaluations],
  );

  const value: AppContextValue = {
    theme,
    toggleTheme,
    usernameInput,
    setUsernameInput,
    analytics,
    evaluations,
    roadmap,
    loading,
    error,
    loadProfile,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
