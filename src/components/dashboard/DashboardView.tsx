import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Compass,
  Flame,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { DashboardStats } from '../../types/launchpad.ts';

export function DashboardView() {
  const { session, navigate, userProgress } = useApp();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<DashboardStats>('/api/dashboard');
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      void loadDashboard();
    }
  }, [session, userProgress]);

  if (loading && !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 rounded bg-[#E2E8F0] dark:bg-[#1E293B]" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] text-center space-y-3">
        <div className="text-sm text-rose-600 dark:text-rose-400">{error}</div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#635BFF] text-white text-xs font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  if (!stats) return null;

  const { difficultyBreakdown } = stats;

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Welcome back, {session?.user.name}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Track your daily consistency, topic mastery, and active placement roadmap.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('sheets')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Continue DSA Sheet</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Problems Solved</div>
          <div className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="font-display text-3xl font-bold">{stats.solvedCount}</span>
            <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">/ {stats.totalProblems}</span>
          </div>
          <div className="mt-2 text-xs text-[#16A34A] font-medium tabular-nums">
            {stats.completionPercentage}% overall completion
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Difficulty Distribution
          </div>
          <div className="mt-2.5 space-y-1.5 text-xs tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-[#16A34A] font-medium">Easy</span>
              <span className="font-mono">
                {difficultyBreakdown.Easy.solved} / {difficultyBreakdown.Easy.total}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-amber-600 dark:text-amber-400 font-medium">Medium</span>
              <span className="font-mono">
                {difficultyBreakdown.Medium.solved} / {difficultyBreakdown.Medium.total}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-rose-600 dark:text-rose-400 font-medium">Hard</span>
              <span className="font-mono">
                {difficultyBreakdown.Hard.solved} / {difficultyBreakdown.Hard.total}
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Current Streak</div>
          <div className="mt-2 flex items-center gap-2 tabular-nums">
            <Flame className="w-5 h-5 text-amber-500" />
            <span className="font-display text-3xl font-bold">{stats.currentStreak}</span>
            <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">days</span>
          </div>
          <div className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            Best streak: {stats.longestStreak} days
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] flex flex-col justify-between">
          <div>
            <div className="text-xs font-medium text-[#635BFF]">Daily Challenge</div>
            <div className="font-semibold text-sm mt-1.5 line-clamp-1">
              {stats.dailyChallengeProblem?.title || 'Two Sum'}
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {stats.dailyChallengeProblem?.difficulty} · {stats.dailyChallengeProblem?.topicTags[0]}
            </div>
          </div>
          {stats.dailyChallengeProblem && (
            <button
              type="button"
              onClick={() =>
                navigate('problem', { problemSlug: stats.dailyChallengeProblem!.slug })
              }
              className="mt-3 text-left text-xs font-semibold text-[#635BFF] hover:underline"
            >
              Solve Today&apos;s Challenge →
            </button>
          )}
        </div>
      </div>

      {/* Heatmap + Weekly Chart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold">Activity Heatmap</h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Last 20 weeks of coding and roadmap activity
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              <span>Less</span>
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#E2E8F0] dark:bg-[#1E293B]" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#635BFF]/35" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#635BFF]/70" />
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#635BFF]" />
              <span>More</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid grid-flow-col grid-rows-7 gap-1.5 min-w-[520px]">
              {stats.heatmap.map((cell) => {
                const colorClass =
                  cell.count === 0
                    ? 'bg-[#E2E8F0]/70 dark:bg-[#1E293B]'
                    : cell.count === 1
                    ? 'bg-[#635BFF]/35'
                    : cell.count <= 3
                    ? 'bg-[#635BFF]/70'
                    : 'bg-[#635BFF]';
                return (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${cell.count} action${cell.count === 1 ? '' : 's'}`}
                    className={`w-3.5 h-3.5 rounded-[3px] ${colorClass}`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold">Weekly Activity</h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Actions recorded over the past 7 days
            </p>
          </div>
          <div className="h-44 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weeklyChart}>
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={24}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 91, 255, 0.08)' }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="solved" name="Actions" fill="#635BFF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Topic-wise completion & Continue Learning */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4">
          <h2 className="font-display text-base font-semibold">Topic-wise Completion</h2>
          <div className="space-y-3">
            {stats.topicCompletion.map((item) => (
              <div key={item.topic} className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium">{item.topic}</span>
                  <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {item.solved}/{item.total} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#635BFF] transition-all"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          {/* Continue Learning */}
          {stats.continueRoadmap && (
            <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#635BFF]">
                  <Compass className="w-4 h-4" />
                  <span>Continue Learning</span>
                </div>
                <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {stats.continueRoadmap.completedCount}/{stats.continueRoadmap.totalCount} modules
                </span>
              </div>
              <div className="font-display text-lg font-semibold">
                {stats.continueRoadmap.roadmap.title}
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {stats.continueRoadmap.roadmap.description}
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate('roadmaps', { roadmapId: stats.continueRoadmap!.roadmap.id })
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#635BFF] hover:underline"
              >
                <span>Resume Roadmap</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Recent Activity & Recently Attempted */}
          <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4">
            <h2 className="font-display text-base font-semibold">Recent Activity</h2>
            {stats.recentActivity.length === 0 ? (
              <div className="text-sm text-[#64748B] dark:text-[#94A3B8] py-4">
                No activity logged yet. Solve a problem from any DSA sheet or complete a roadmap module to start your streak.
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
                {stats.recentActivity.map((act, idx) => (
                  <li key={`${act.timestamp}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {act.type === 'solved' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                      ) : (
                        <Code2 className="w-4 h-4 text-[#635BFF] shrink-0" />
                      )}
                      <span className="truncate">{act.label}</span>
                    </div>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] font-mono whitespace-nowrap shrink-0 tabular-nums">
                      {new Date(act.timestamp).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {stats.achievements.length > 0 && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-2">
                  <Award className="w-3.5 h-3.5 text-[#635BFF]" />
                  <span>Unlocked Badges</span>
                </div>
                <div className="text-xs text-[#111827] dark:text-[#F8FAFC]">
                  {stats.achievements.map((a) => a.title).join(' · ')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
