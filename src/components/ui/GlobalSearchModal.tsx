import { useMemo, useState } from 'react';
import { BookOpen, Code2, Compass, FileText, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { PLACEMENT_TOPICS } from '../../data/placementData.ts';

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen, problems, sheets, roadmaps, navigate } = useApp();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedProblems = problems
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.topicTags.some((t) => t.toLowerCase().includes(q)) ||
          p.companies.some((c) => c.toLowerCase().includes(q))
      )
      .slice(0, 6);

    const matchedSheets = sheets
      .filter((s) => !q || s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q))
      .slice(0, 3);

    const matchedRoadmaps = roadmaps
      .filter((r) => !q || r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q))
      .slice(0, 3);

    const matchedPlacement = PLACEMENT_TOPICS.filter(
      (t) => !q || t.title.toLowerCase().includes(q) || t.section.toLowerCase().includes(q)
    ).slice(0, 3);

    return { matchedProblems, matchedSheets, matchedRoadmaps, matchedPlacement };
  }, [problems, query, roadmaps, sheets]);

  if (!searchOpen) return null;

  const close = () => {
    setSearchOpen(false);
    setQuery('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/50 backdrop-blur-[2px]"
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <Search className="w-4 h-4 text-[#64748B] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search problems, topics, companies, sheets, or roadmaps..."
            className="w-full bg-transparent text-sm text-[#111827] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Close search"
            className="p-1 text-[#64748B] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          {results.matchedProblems.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Problems
              </div>
              {results.matchedProblems.map((prob) => (
                <button
                  key={prob.id}
                  type="button"
                  onClick={() => {
                    navigate('problem', { problemSlug: prob.slug });
                    close();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Code2 className="w-4 h-4 text-[#635BFF] shrink-0" />
                    <span className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC] truncate">
                      {prob.title}
                    </span>
                  </div>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap shrink-0">
                    {prob.difficulty} · {prob.topicTags[0]}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.matchedSheets.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                DSA Sheets
              </div>
              {results.matchedSheets.map((sheet) => (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => {
                    navigate('sheets', { sheetId: sheet.id });
                    close();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-[#635BFF] shrink-0" />
                    <span className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC] truncate">
                      {sheet.title}
                    </span>
                  </div>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap shrink-0">
                    {sheet.category}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.matchedRoadmaps.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Roadmaps
              </div>
              {results.matchedRoadmaps.map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => {
                    navigate('roadmaps', { roadmapId: rm.id });
                    close();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Compass className="w-4 h-4 text-[#635BFF] shrink-0" />
                    <span className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC] truncate">
                      {rm.title}
                    </span>
                  </div>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap shrink-0">
                    {rm.estimatedWeeks} weeks
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.matchedPlacement.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Placement Preparation
              </div>
              {results.matchedPlacement.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    navigate('placement');
                    close();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="w-4 h-4 text-[#635BFF] shrink-0" />
                    <span className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC] truncate">
                      {topic.title}
                    </span>
                  </div>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap shrink-0">
                    {topic.section}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.matchedProblems.length === 0 &&
            results.matchedSheets.length === 0 &&
            results.matchedRoadmaps.length === 0 &&
            results.matchedPlacement.length === 0 && (
              <div className="p-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
                No matching problems, sheets, or roadmaps found for &ldquo;{query}&rdquo;.
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
