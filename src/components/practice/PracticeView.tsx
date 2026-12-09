import { useMemo, useState } from 'react';
import { Bookmark, Check, Flame, Search, Shuffle } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import type { Difficulty } from '../../types/launchpad.ts';

const COMPANIES = [
  'All',
  'Google',
  'Amazon',
  'Microsoft',
  'Meta',
  'Adobe',
  'Flipkart',
  'Uber',
  'Atlassian',
];

export function PracticeView() {
  const {
    problems,
    dailyChallenge,
    userProgress,
    userBookmarks,
    navigate,
    toggleProblemSolved,
    toggleBookmark,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'all' | 'attempted' | 'bookmarked'>('all');
  const [companyFilter, setCompanyFilter] = useState<string>('All');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>('All');
  const [query, setQuery] = useState('');

  const allTopics = useMemo(() => {
    const set = new Set<string>();
    for (const p of problems) {
      for (const t of p.topicTags) set.add(t);
    }
    return ['All', ...Array.from(set).sort()];
  }, [problems]);

  const dailyProblem = useMemo(
    () => problems.find((p) => p.id === dailyChallenge?.problemId) || problems[0],
    [dailyChallenge, problems]
  );

  const filtered = useMemo(() => {
    return problems.filter((p) => {
      if (tab === 'attempted' && !userProgress[p.id]) return false;
      if (tab === 'bookmarked' && !userBookmarks.includes(p.id)) return false;
      if (companyFilter !== 'All' && !p.companies.includes(companyFilter)) return false;
      if (topicFilter !== 'All' && !p.topicTags.includes(topicFilter)) return false;
      if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hit =
          p.title.toLowerCase().includes(q) ||
          p.topicTags.some((t) => t.toLowerCase().includes(q)) ||
          p.companies.some((c) => c.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [companyFilter, difficultyFilter, problems, query, tab, topicFilter, userBookmarks, userProgress]);

  const handleRandomPick = () => {
    const pool = filtered.length > 0 ? filtered : problems;
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    navigate('problem', { problemSlug: picked.slug });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Practice Arena</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Filter by company, topic, or difficulty — or launch a random interview problem.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRandomPick}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Shuffle className="w-4 h-4" />
          <span>Random Problem</span>
        </button>
      </div>

      {/* Daily Challenge Banner */}
      {dailyProblem && (
        <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#635BFF]">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Daily Coding Challenge · {dailyChallenge?.date}</span>
            </div>
            <h2 className="font-display text-lg font-bold">{dailyProblem.title}</h2>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {dailyProblem.difficulty} · {dailyProblem.topicTags.join(' · ')} ·{' '}
              {dailyProblem.companies.slice(0, 3).join(', ')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('problem', { problemSlug: dailyProblem.slug })}
            className="px-4 py-2 rounded-lg bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Solve Daily Challenge →
          </button>
        </div>
      )}

      {/* Tabs & Company Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 p-1 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]">
            {[
              { id: 'all', label: `All Problems (${problems.length})` },
              { id: 'attempted', label: `Recently Attempted (${Object.keys(userProgress).length})` },
              { id: 'bookmarked', label: `Bookmarked (${userBookmarks.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as 'all' | 'attempted' | 'bookmarked')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#635BFF] text-white'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Company Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {COMPANIES.map((company) => (
            <button
              key={company}
              type="button"
              onClick={() => setCompanyFilter(company)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                companyFilter === company
                  ? 'bg-[#635BFF]/10 border-[#635BFF] text-[#635BFF]'
                  : 'bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {company}
            </button>
          ))}
        </div>

        {/* Search + Topic + Difficulty */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search problem title, tag, or company..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-sm focus:outline-none focus:border-[#635BFF]"
            />
          </div>
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Topic filter"
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium"
          >
            {allTopics.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All Topics' : t}
              </option>
            ))}
          </select>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as 'All' | Difficulty)}
            aria-label="Difficulty filter"
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      {/* Results Table */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="text-sm font-medium">No problems match these filters.</div>
            <button
              type="button"
              onClick={() => {
                setTab('all');
                setCompanyFilter('All');
                setTopicFilter('All');
                setDifficultyFilter('All');
                setQuery('');
                showToast('Filters reset.', 'info');
              }}
              className="text-xs font-semibold text-[#635BFF] hover:underline"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-3 px-4 w-12">Done</th>
                  <th className="py-3 px-4">Problem</th>
                  <th className="py-3 px-4">Difficulty</th>
                  <th className="py-3 px-4 hidden md:table-cell">Companies</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
                {filtered.map((p) => {
                  const isSolved = Boolean(userProgress[p.id]?.solved);
                  const isBookmarked = userBookmarks.includes(p.id);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/30">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => void toggleProblemSolved(p.id, !isSolved)}
                          aria-label={`Mark ${p.title} solved`}
                          className={`w-5 h-5 rounded flex items-center justify-center border ${
                            isSolved
                              ? 'bg-[#16A34A] border-[#16A34A] text-white'
                              : 'border-[#CBD5E1] dark:border-[#334155]'
                          }`}
                        >
                          {isSolved && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => navigate('problem', { problemSlug: p.slug })}
                          className="font-medium hover:text-[#635BFF] text-left"
                        >
                          {p.title}
                        </button>
                        <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                          {p.topicTags.join(' · ')}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            p.difficulty === 'Easy'
                              ? 'text-[#16A34A]'
                              : p.difficulty === 'Medium'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#64748B] dark:text-[#94A3B8] hidden md:table-cell">
                        {p.companies.join(' · ')}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleBookmark(p.id)}
                            aria-label="Bookmark problem"
                            className={`p-1.5 rounded-md ${
                              isBookmarked ? 'text-[#635BFF]' : 'text-[#64748B]'
                            }`}
                          >
                            <Bookmark className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('problem', { problemSlug: p.slug })}
                            className="px-3 py-1.5 rounded-md bg-[#635BFF]/10 text-[#635BFF] hover:bg-[#635BFF] hover:text-white text-xs font-semibold transition-colors"
                          >
                            Solve
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
