import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, setMemoryToken } from '../lib/api.ts';
import type {
  AuthSessionUser,
  CatalogPayload,
  DailyChallenge,
  DSASheet,
  Problem,
  ProgrammingLanguage,
  Roadmap,
  Topic,
  UserNotes,
  UserProblemProgress,
} from '../types/launchpad.ts';

export type AppView =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'sheets'
  | 'problem'
  | 'roadmaps'
  | 'practice'
  | 'placement'
  | 'profile'
  | 'admin';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface NavigateOptions {
  sheetId?: string;
  problemSlug?: string;
  roadmapId?: string;
  authMode?: 'login' | 'register' | 'forgot';
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  view: AppView;
  authMode: 'login' | 'register' | 'forgot';
  activeSheetId: string;
  activeProblemSlug: string;
  activeRoadmapId: string;
  navigate: (nextView: AppView, opts?: NavigateOptions) => void;
  session: AuthSessionUser | null;
  authLoading: boolean;
  catalogLoading: boolean;
  sheets: DSASheet[];
  topics: Topic[];
  problems: Problem[];
  roadmaps: Roadmap[];
  dailyChallenge: DailyChallenge | null;
  userProgress: Record<string, UserProblemProgress>;
  userBookmarks: string[];
  userNotes: Record<string, UserNotes>;
  userRoadmapProgress: Record<string, string[]>;
  toasts: ToastItem[];
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  refreshAll: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    college?: string;
    graduationYear?: number;
    preferredLanguage?: ProgrammingLanguage;
  }) => Promise<string>;
  logout: () => Promise<void>;
  toggleProblemSolved: (problemId: string, nextSolved: boolean) => Promise<void>;
  toggleBookmark: (problemId: string) => Promise<void>;
  saveNote: (problemId: string, content: string) => Promise<void>;
  toggleRoadmapModule: (roadmapId: string, moduleId: string, completed: boolean) => Promise<void>;
  togglePlacementTopic: (topicId: string, completed: boolean) => Promise<void>;
  setSessionDirect: (session: AuthSessionUser | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('launchpad_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  const [view, setView] = useState<AppView>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [activeSheetId, setActiveSheetId] = useState<string>('sheet-striver-a2z');
  const [activeProblemSlug, setActiveProblemSlug] = useState<string>('two-sum');
  const [activeRoadmapId, setActiveRoadmapId] = useState<string>('rm-complete-dsa');

  const [session, setSession] = useState<AuthSessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);

  const [sheets, setSheets] = useState<DSASheet[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [dailyChallenge, setDailyChallenge] = useState<DailyChallenge | null>(null);
  const [userProgress, setUserProgress] = useState<Record<string, UserProblemProgress>>({});
  const [userBookmarks, setUserBookmarks] = useState<string[]>([]);
  const [userNotes, setUserNotes] = useState<Record<string, UserNotes>>({});
  const [userRoadmapProgress, setUserRoadmapProgress] = useState<Record<string, string[]>>({});
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('launchpad_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const data = await apiFetch<CatalogPayload>('/api/catalog');
      setSheets(data.sheets);
      setTopics(data.topics);
      setProblems(data.problems);
      setRoadmaps(data.roadmaps);
      setDailyChallenge(data.dailyChallenge);
      setUserProgress(data.userProgress || {});
      setUserBookmarks(data.userBookmarks || []);
      setUserNotes(data.userNotes || {});
      setUserRoadmapProgress(data.userRoadmapProgress || {});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load curriculum catalog.', 'error');
    } finally {
      setCatalogLoading(false);
    }
  }, [showToast]);

  const refreshAll = useCallback(async () => {
    try {
      const me = await apiFetch<{ session: AuthSessionUser | null }>('/api/auth/me');
      setSession(me.session);
    } catch {
      setSession(null);
    } finally {
      setAuthLoading(false);
    }
    await refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const navigate = useCallback(
    (nextView: AppView, opts?: NavigateOptions) => {
      if (opts?.sheetId) setActiveSheetId(opts.sheetId);
      if (opts?.problemSlug) setActiveProblemSlug(opts.problemSlug);
      if (opts?.roadmapId) setActiveRoadmapId(opts.roadmapId);
      if (opts?.authMode) setAuthMode(opts.authMode);

      const protectedViews: AppView[] = ['dashboard', 'profile', 'admin'];
      if (protectedViews.includes(nextView) && !session && !authLoading) {
        setAuthMode('login');
        setView('auth');
        showToast('Sign in to access your personalized workspace.', 'info');
        return;
      }

      setView(nextView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [authLoading, session, showToast]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ token: string; session: AuthSessionUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setMemoryToken(res.token);
      setSession(res.session);
      await refreshCatalog();
      showToast(`Welcome back, ${res.session.user.name}.`, 'success');
      setView('dashboard');
    },
    [refreshCatalog, showToast]
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      college?: string;
      graduationYear?: number;
      preferredLanguage?: ProgrammingLanguage;
    }) => {
      const res = await apiFetch<{ token: string; recoveryKey: string; session: AuthSessionUser }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      setMemoryToken(res.token);
      setSession(res.session);
      await refreshCatalog();
      showToast('Account created! Save your recovery key for password resets.', 'success');
      return res.recoveryKey;
    },
    [refreshCatalog, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error during logout
    }
    setMemoryToken(null);
    setSession(null);
    setUserProgress({});
    setUserBookmarks([]);
    setUserNotes({});
    setUserRoadmapProgress({});
    setView('landing');
    showToast('Signed out successfully.', 'info');
  }, [showToast]);

  const toggleProblemSolved = useCallback(
    async (problemId: string, nextSolved: boolean) => {
      if (!session) {
        setAuthMode('login');
        setView('auth');
        showToast('Sign in to save your solved progress.', 'info');
        return;
      }
      const res = await apiFetch<{ progress: UserProblemProgress; session: AuthSessionUser }>(
        '/api/progress/problem',
        {
          method: 'POST',
          body: JSON.stringify({ problemId, solved: nextSolved }),
        }
      );
      setUserProgress((prev) => ({ ...prev, [problemId]: res.progress }));
      setSession(res.session);
      showToast(nextSolved ? 'Marked as solved.' : 'Marked as unsolved.', 'success');
    },
    [session, showToast]
  );

  const toggleBookmark = useCallback(
    async (problemId: string) => {
      if (!session) {
        setAuthMode('login');
        setView('auth');
        showToast('Sign in to bookmark problems.', 'info');
        return;
      }
      const res = await apiFetch<{ bookmarked: boolean }>('/api/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ problemId }),
      });
      setUserBookmarks((prev) =>
        res.bookmarked ? Array.from(new Set([...prev, problemId])) : prev.filter((id) => id !== problemId)
      );
      showToast(res.bookmarked ? 'Added to bookmarks.' : 'Removed from bookmarks.', 'info');
    },
    [session, showToast]
  );

  const saveNote = useCallback(
    async (problemId: string, content: string) => {
      if (!session) {
        setAuthMode('login');
        setView('auth');
        showToast('Sign in to save personal notes.', 'info');
        return;
      }
      const res = await apiFetch<{ note: UserNotes }>(`/api/notes/${problemId}`, {
        method: 'PUT',
        body: JSON.stringify({ content }),
      });
      setUserNotes((prev) => ({ ...prev, [problemId]: res.note }));
      showToast('Personal notes saved.', 'success');
    },
    [session, showToast]
  );

  const toggleRoadmapModule = useCallback(
    async (roadmapId: string, moduleId: string, completed: boolean) => {
      if (!session) {
        setAuthMode('login');
        setView('auth');
        showToast('Sign in to track roadmap completion.', 'info');
        return;
      }
      const res = await apiFetch<{ completedModuleIds: string[]; session: AuthSessionUser }>(
        '/api/progress/roadmap',
        {
          method: 'POST',
          body: JSON.stringify({ roadmapId, moduleId, completed }),
        }
      );
      setUserRoadmapProgress((prev) => ({ ...prev, [roadmapId]: res.completedModuleIds }));
      setSession(res.session);
      showToast(completed ? 'Module completed.' : 'Module unmarked.', 'success');
    },
    [session, showToast]
  );

  const togglePlacementTopic = useCallback(
    async (topicId: string, completed: boolean) => {
      if (!session) {
        setAuthMode('login');
        setView('auth');
        showToast('Sign in to track placement preparation.', 'info');
        return;
      }
      const res = await apiFetch<{ completedPlacementTopics: string[] }>('/api/progress/placement', {
        method: 'POST',
        body: JSON.stringify({ topicId, completed }),
      });
      setSession((prev) =>
        prev ? { ...prev, completedPlacementTopics: res.completedPlacementTopics } : prev
      );
      showToast(completed ? 'Topic marked reviewed.' : 'Topic unmarked.', 'info');
    },
    [session, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        view,
        authMode,
        activeSheetId,
        activeProblemSlug,
        activeRoadmapId,
        navigate,
        session,
        authLoading,
        catalogLoading,
        sheets,
        topics,
        problems,
        roadmaps,
        dailyChallenge,
        userProgress,
        userBookmarks,
        userNotes,
        userRoadmapProgress,
        toasts,
        showToast,
        dismissToast,
        searchOpen,
        setSearchOpen,
        refreshAll,
        login,
        register,
        logout,
        toggleProblemSolved,
        toggleBookmark,
        saveNote,
        toggleRoadmapModule,
        togglePlacementTopic,
        setSessionDirect: setSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
