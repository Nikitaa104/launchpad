import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Code2,
  Compass,
  Flame,
  ListChecks,
  Moon,
  Rocket,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

const TESTIMONIALS = [
  {
    name: 'Ananya Deshmukh',
    role: 'SDE-1, Amazon',
    college: 'NIT Trichy · Class of 2025',
    avatar: '/src/assets/images/avatar_engineer_ananya_1796432654687.jpg',
    quote:
      'Before Launchpad, my prep was scattered across five browser tabs. Following the Striver A2Z topic sequence and tracking daily streaks pushed me from 40 to 260 solved problems in four months.',
  },
  {
    name: 'Rohan Kulkarni',
    role: 'Software Engineer, Google',
    college: 'IIIT Hyderabad · Class of 2025',
    avatar: '/src/assets/images/avatar_engineer_rohan_1796432653536.jpg',
    quote:
      'Having Core CS notes, company-tagged problems, and an instant code runner inside one workspace cut my revision time in half during placement week.',
  },
  {
    name: 'Maya Krishnan',
    role: 'Backend Engineer, Atlassian',
    college: 'BITS Pilani · Class of 2024',
    avatar: '/src/assets/images/avatar_engineer_maya_1796432653847.jpg',
    quote:
      'The System Design and Backend roadmaps bridged the gap between LeetCode algorithms and real architecture rounds. Every module mapped cleanly to interview expectations.',
  },
];

export function LandingPage() {
  const { navigate, session, theme, toggleTheme, sheets, roadmaps, problems } = useApp();

  const popularSheets = sheets.filter((s) => s.category === 'Official').slice(0, 4);
  const featuredRoadmaps = roadmaps.slice(0, 6);
  const trendingProblems = problems.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC]">
      {/* Top Bar Contract: Brand wordmark | 4-5 single-line nav links | Primary action */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-[#1E293B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-md bg-[#635BFF] text-white flex items-center justify-center">
              <Rocket className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">Launchpad</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#64748B] dark:text-[#94A3B8]">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate('sheets')}
              className="hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              DSA Sheets
            </button>
            <button
              type="button"
              onClick={() => navigate('roadmaps')}
              className="hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Roadmaps
            </button>
            <button
              type="button"
              onClick={() => navigate('practice')}
              className="hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Practice
            </button>
            <button
              type="button"
              onClick={() => navigate('placement')}
              className="hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Resources
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            {session ? (
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="px-4 py-2 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('auth', { authMode: 'register' })}
                className="px-4 py-2 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Get Started
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#635BFF] mb-3">
              Your Journey · Your Growth · Your Launchpad
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance leading-[1.12]">
              Everything You Need to Crack Your Next Tech Interview.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#64748B] dark:text-[#94A3B8] max-w-xl leading-relaxed">
              Learn DSA, practice consistently, follow structured roadmaps, and track your progress — all in one place.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate(session ? 'dashboard' : 'auth', { authMode: 'register' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Start Learning</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('sheets')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#635BFF] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore DSA Sheets</span>
              </button>
              {!session && (
                <button
                  type="button"
                  onClick={() => navigate('auth', { authMode: 'login' })}
                  className="px-3 py-2 text-sm font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] whitespace-nowrap shrink-0"
                >
                  Sign In
                </button>
              )}
            </div>

            <div className="mt-10 pt-6 border-t border-[#E2E8F0] dark:border-[#1E293B] grid grid-cols-3 gap-6">
              <div>
                <div className="font-display text-2xl font-bold tabular-nums">4 Sheets</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  A2Z, SDE, Blind 75 & 450
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold tabular-nums">10 Roadmaps</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  DSA, Languages & Systems
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold tabular-nums">4 Languages</div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  C++, Java, Python & JS
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Product Preview */}
          <div className="lg:col-span-6 flex items-stretch">
            <div className="w-full rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] p-6 flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1E293B] pb-4">
                <div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Student Workspace Preview</div>
                  <div className="font-display text-base font-semibold mt-0.5">
                    Striver A2Z DSA Sheet · Progress Overview
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#16A34A] tabular-nums">
                  <Flame className="w-4 h-4" />
                  <span>14-day streak</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19]">
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Problems Solved</div>
                  <div className="font-display text-2xl font-bold mt-1 tabular-nums">128</div>
                  <div className="text-xs text-[#16A34A] mt-0.5 tabular-nums">+12 this week</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19]">
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Difficulty Split</div>
                  <div className="font-mono text-xs font-medium mt-2 space-y-1 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#16A34A]">Easy</span>
                      <span>54</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-amber-600 dark:text-amber-400">Medium</span>
                      <span>58</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-rose-600 dark:text-rose-400">Hard</span>
                      <span>16</span>
                    </div>
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19]">
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Daily Goal</div>
                  <div className="font-display text-2xl font-bold mt-1 tabular-nums">100%</div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
                    2 / 2 today
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  Topic Mastery
                </div>
                {[
                  { name: 'Arrays & Sliding Window', pct: 86 },
                  { name: 'Binary Search & Trees', pct: 72 },
                  { name: 'Graphs & Dynamic Programming', pct: 48 },
                ].map((row) => (
                  <div key={row.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{row.name}</span>
                      <span className="font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {row.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#635BFF]"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <div className="min-w-0">
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Featured Practice</div>
                  <div className="text-sm font-semibold truncate">
                    Maximum Subarray (Kadane&apos;s Algorithm)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('problem', { problemSlug: 'maximum-subarray' })}
                  className="px-3.5 py-2 rounded-lg bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  Open Studio
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Popular DSA Sheets */}
      <section className="border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Popular DSA Sheets
              </h2>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1.5">
                Topic-organized problem sets with built-in editorials, notes, and completion tracking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('sheets')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#635BFF] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View all sheets</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularSheets.map((sheet) => {
              const count = problems.filter((p) =>
                p.sheetMappings.some((m) => m.sheetId === sheet.id)
              ).length;
              return (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => navigate('sheets', { sheetId: sheet.id })}
                  className="text-left p-5 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] hover:border-[#635BFF] transition-colors flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {sheet.category} · {count} curated problems
                    </div>
                    <h3 className="font-display text-lg font-semibold mt-1.5">{sheet.title}</h3>
                    <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-2 line-clamp-3">
                      {sheet.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs font-medium text-[#635BFF] pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] tabular-nums">
                    <span>Est. {sheet.estimatedHours}h</span>
                    <span>Open Sheet →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2: Structured Learning Paths */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Structured Learning Paths
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1.5">
              Step-by-step roadmaps covering DSA, core languages, full-stack engineering, ML, and system design.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('roadmaps')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#635BFF] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Explore all 10 roadmaps</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredRoadmaps.map((rm) => (
            <button
              key={rm.id}
              type="button"
              onClick={() => navigate('roadmaps', { roadmapId: rm.id })}
              className="text-left p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#635BFF] transition-colors flex flex-col justify-between gap-4"
            >
              <div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {rm.category} · {rm.level} · {rm.estimatedWeeks} weeks
                </div>
                <h3 className="font-display text-lg font-semibold mt-1.5">{rm.title}</h3>
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-2 line-clamp-2">
                  {rm.description}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8] pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] tabular-nums">
                <span>{rm.modules.length} learning modules</span>
                <span className="text-[#635BFF] font-medium">View Path →</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: Trending Coding Problems */}
      <section className="border-y border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Trending Coding Problems
              </h2>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1.5">
                Frequently asked interview challenges ready to solve in C++, Java, Python, or JavaScript.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('practice')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#635BFF] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Open Practice Arena</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-[#1E293B]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-3 px-4">Problem</th>
                  <th className="py-3 px-4">Difficulty</th>
                  <th className="py-3 px-4 hidden md:table-cell">Topic</th>
                  <th className="py-3 px-4 hidden lg:table-cell">Top Companies</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
                {trendingProblems.map((prob) => (
                  <tr
                    key={prob.id}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-medium">{prob.title}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-medium ${
                          prob.difficulty === 'Easy'
                            ? 'text-[#16A34A]'
                            : prob.difficulty === 'Medium'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {prob.difficulty}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#64748B] dark:text-[#94A3B8] hidden md:table-cell">
                      {prob.topicTags.slice(0, 2).join(' · ')}
                    </td>
                    <td className="py-3.5 px-4 text-[#64748B] dark:text-[#94A3B8] hidden lg:table-cell">
                      {prob.companies.slice(0, 3).join(' · ')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate('problem', { problemSlug: prob.slug })}
                        className="px-3 py-1.5 rounded-md bg-[#635BFF]/10 text-[#635BFF] hover:bg-[#635BFF] hover:text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        Solve
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4 & 5: Your Progress Visualized + Placement Preparation Resources */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 items-stretch">
        <div className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#635BFF]">
              <TrendingUp className="w-4 h-4" />
              <span>Your Progress, Visualized</span>
            </div>
            <h2 className="font-display text-2xl font-bold mt-2">
              Measure consistency, not guesswork.
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-2 leading-relaxed">
              Every solved problem, code run, and roadmap milestone feeds into your daily streak, activity heatmap, and topic-wise completion breakdown.
            </p>
          </div>

          <div className="grid grid-cols-14 gap-1.5 py-2">
            {Array.from({ length: 56 }, (_, idx) => {
              const level = (idx * 7 + (idx % 5)) % 4;
              const cls =
                level === 0
                  ? 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                  : level === 1
                  ? 'bg-[#635BFF]/30'
                  : level === 2
                  ? 'bg-[#635BFF]/65'
                  : 'bg-[#635BFF]';
              return <div key={idx} className={`aspect-square rounded-[3px] ${cls}`} />;
            })}
          </div>

          <button
            type="button"
            onClick={() => navigate(session ? 'dashboard' : 'auth', { authMode: 'register' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#635BFF] hover:underline"
          >
            <span>Open Personal Analytics</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#635BFF]">
              <BookOpen className="w-4 h-4" />
              <span>Placement Preparation Resources</span>
            </div>
            <h2 className="font-display text-2xl font-bold mt-2">
              Beyond algorithms: Core CS, SQL & interviews.
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-2 leading-relaxed">
              Structured revision guides for Operating Systems, DBMS, Computer Networks, OOP, SQL, interactive Aptitude quizzes, HR STAR frameworks, and company-specific interview playbooks.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              'Operating Systems & DBMS',
              'Computer Networks & OOP',
              'SQL & Aptitude Quizzes',
              'Google, Amazon & Meta Guides',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-[#111827] dark:text-[#F8FAFC]">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                <span className="truncate">{item}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate('placement')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#635BFF] hover:underline"
          >
            <span>Browse Placement Prep</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Section 6: Testimonials */}
      <section className="border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Built for students targeting top engineering roles.
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1.5">
              Real placement outcomes from consistent, structured preparation.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="p-6 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B] flex flex-col justify-between gap-5"
              >
                <p className="text-sm text-[#111827] dark:text-[#F8FAFC] leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3 pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <img
                    src={t.avatar}
                    alt={t.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#E2E8F0] dark:border-[#1E293B]"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{t.name}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                      {t.role} · {t.college}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] dark:border-[#1E293B] py-12 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 font-display text-base font-bold">
              <span className="w-6 h-6 rounded bg-[#635BFF] text-white flex items-center justify-center">
                <Rocket className="w-3.5 h-3.5" />
              </span>
              <span>Launchpad</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-3 leading-relaxed">
              Your Journey. Your Growth. Your Launchpad.
            </p>
          </div>

          <div>
            <div className="text-xs font-semibold mb-3">DSA & Practice</div>
            <ul className="space-y-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <li>
                <button type="button" onClick={() => navigate('sheets')} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Striver A2Z Sheet
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('sheets', { sheetId: 'sheet-blind-75' })} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Blind 75
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('practice')} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Company-wise Practice
                </button>
              </li>
            </ul>
          </div>

          <div>
            <div className="text-xs font-semibold mb-3">Career Tracks</div>
            <ul className="space-y-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <li>
                <button type="button" onClick={() => navigate('roadmaps')} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Learning Roadmaps
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('placement')} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Core CS & Placement Prep
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('dashboard')} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Student Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div>
            <div className="text-xs font-semibold mb-3">Account & Tools</div>
            <ul className="space-y-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <li>
                <button type="button" onClick={() => navigate('auth', { authMode: 'login' })} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Sign In / Register
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('admin')} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Admin Console
                </button>
              </li>
              <li>
                <button type="button" onClick={toggleTheme} className="hover:text-[#111827] dark:hover:text-[#F8FAFC]">
                  Switch to {theme === 'light' ? 'Dark' : 'Light'} Mode
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E2E8F0] dark:border-[#1E293B] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span>© {new Date().getFullYear()} Launchpad. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <ListChecks className="w-3.5 h-3.5" /> Curated Sheets
            </span>
            <span className="inline-flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" /> 10 Roadmaps
            </span>
            <span className="inline-flex items-center gap-1">
              <Code2 className="w-3.5 h-3.5" /> Judge0 Sandbox
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
