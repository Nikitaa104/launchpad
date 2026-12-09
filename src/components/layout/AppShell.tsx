import React, { useState } from 'react';
import {
  Briefcase,
  Code2,
  Compass,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Rocket,
  Search,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AppView, useApp } from '../../context/AppContext.tsx';

const VIEW_LABELS: Record<AppView, string> = {
  landing: 'Home',
  auth: 'Account',
  dashboard: 'Dashboard',
  sheets: 'DSA Sheets',
  problem: 'Problem Studio',
  roadmaps: 'Roadmaps',
  practice: 'Practice',
  placement: 'Placement Prep',
  profile: 'Profile & Settings',
  admin: 'Admin Panel',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    view,
    navigate,
    session,
    logout,
    theme,
    toggleTheme,
    setSearchOpen,
    problems,
    userProgress,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const solvedCount = Object.values(userProgress).filter((p) => p.solved).length;

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'sheets', label: 'DSA Sheets', icon: <ListChecks className="w-4 h-4" /> },
    { id: 'roadmaps', label: 'Roadmaps', icon: <Compass className="w-4 h-4" /> },
    { id: 'practice', label: 'Practice', icon: <Code2 className="w-4 h-4" /> },
    { id: 'placement', label: 'Placement Prep', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
    { id: 'admin', label: 'Admin', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  const handleNav = (id: AppView) => {
    navigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-md bg-[#635BFF] text-white flex items-center justify-center">
              <Rocket className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">Launchpad</span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const active = view === item.id || (item.id === 'practice' && view === 'problem');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#635BFF]/10 text-[#635BFF] dark:bg-[#635BFF]/20 dark:text-[#9892FF]'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
          {session ? (
            <>
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center justify-between tabular-nums">
                <span>Solved</span>
                <span className="font-mono font-medium text-[#111827] dark:text-[#F8FAFC]">
                  {solvedCount} / {problems.length}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleNav('profile')}
                  className="flex items-center gap-2.5 min-w-0 text-left"
                >
                  <img
                    src={session.profile.avatarUrl}
                    alt={session.user.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0] dark:border-[#1E293B] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{session.user.name}</div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      {session.user.role === 'admin' ? 'Admin' : 'Student'} · {session.profile.currentStreak}d streak
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-1.5 rounded-md text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth', { authMode: 'login' })}
              className="w-full py-2 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-sm font-medium transition-colors"
            >
              Sign In to Track Progress
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/50"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 h-full bg-white dark:bg-[#111827] border-r border-[#E2E8F0] dark:border-[#1E293B] p-4 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <button
                  type="button"
                  onClick={() => handleNav('landing')}
                  className="flex items-center gap-2 font-display text-lg font-bold"
                >
                  <span className="w-7 h-7 rounded-md bg-[#635BFF] text-white flex items-center justify-center">
                    <Rocket className="w-4 h-4" />
                  </span>
                  <span>Launchpad</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 text-[#64748B]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const active = view === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                        active
                          ? 'bg-[#635BFF]/10 text-[#635BFF]'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            {session ? (
              <button
                type="button"
                onClick={() => {
                  void logout();
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 px-4 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-sm font-medium flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  navigate('auth', { authMode: 'login' });
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#635BFF] text-white text-sm font-medium"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#64748B] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <button
                type="button"
                onClick={() => navigate('landing')}
                className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] hidden sm:inline"
              >
                Launchpad
              </button>
              <span className="text-[#CBD5E1] dark:text-[#334155] hidden sm:inline">/</span>
              <span className="font-semibold text-[#111827] dark:text-[#F8FAFC] truncate">
                {VIEW_LABELS[view]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs text-[#64748B] dark:text-[#94A3B8] hover:border-[#635BFF] transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search problems...</span>
              <span className="font-mono text-[11px] hidden md:inline">⌘K</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors shrink-0"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {!session && (
              <button
                type="button"
                onClick={() => navigate('auth', { authMode: 'login' })}
                className="px-3.5 py-1.5 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
