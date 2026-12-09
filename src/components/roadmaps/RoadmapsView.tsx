import { useMemo, useState } from 'react';
import { Check, Clock, ExternalLink, Layers } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export function RoadmapsView() {
  const { roadmaps, activeRoadmapId, navigate, userRoadmapProgress, toggleRoadmapModule } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const filteredRoadmaps = useMemo(
    () =>
      categoryFilter === 'All'
        ? roadmaps
        : roadmaps.filter((r) => r.category === categoryFilter),
    [categoryFilter, roadmaps]
  );

  const selectedRoadmap = useMemo(
    () => roadmaps.find((r) => r.id === activeRoadmapId) || filteredRoadmaps[0] || roadmaps[0],
    [activeRoadmapId, filteredRoadmaps, roadmaps]
  );

  const completedIds = selectedRoadmap
    ? userRoadmapProgress[selectedRoadmap.id] || []
    : [];
  const totalModules = selectedRoadmap?.modules.length || 0;
  const pct = totalModules > 0 ? Math.round((completedIds.length / totalModules) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Learning Roadmaps</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Structured step-by-step career and algorithmic learning paths with module tracking.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]">
          {['All', 'DSA', 'Language', 'Development', 'Specialized', 'Interview'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#635BFF] text-white'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Roadmap Picker List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredRoadmaps.map((rm) => {
            const done = (userRoadmapProgress[rm.id] || []).length;
            const total = rm.modules.length;
            const rmPct = total > 0 ? Math.round((done / total) * 100) : 0;
            const active = selectedRoadmap?.id === rm.id;

            return (
              <button
                key={rm.id}
                type="button"
                onClick={() => navigate('roadmaps', { roadmapId: rm.id })}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  active
                    ? 'bg-white dark:bg-[#111827] border-[#635BFF]'
                    : 'bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#635BFF]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  <span>
                    {rm.category} · {rm.level}
                  </span>
                  <span className="font-mono">{rmPct}%</span>
                </div>
                <div className="font-display font-semibold text-sm mt-1">{rm.title}</div>
                <div className="mt-2.5 h-1.5 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] overflow-hidden">
                  <div
                    className="h-full bg-[#635BFF] transition-all"
                    style={{ width: `${rmPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Visual Milestone Path */}
        {selectedRoadmap && (
          <div className="lg:col-span-8 space-y-6">
            <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {selectedRoadmap.category} · {selectedRoadmap.level} · Est.{' '}
                    {selectedRoadmap.estimatedWeeks} weeks
                  </div>
                  <h2 className="font-display text-xl font-bold mt-1">{selectedRoadmap.title}</h2>
                </div>
                <div className="text-left sm:text-right tabular-nums shrink-0">
                  <div className="font-display text-2xl font-bold text-[#635BFF]">{pct}%</div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {completedIds.length} of {totalModules} modules
                  </div>
                </div>
              </div>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                {selectedRoadmap.description}
              </p>
              <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] overflow-hidden">
                <div className="h-full bg-[#635BFF] transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>

            {/* Connected Module Nodes */}
            <div className="relative pl-6 space-y-5">
              <div
                aria-hidden="true"
                className="absolute left-[11px] top-4 bottom-4 w-px bg-[#E2E8F0] dark:bg-[#1E293B]"
              />
              {selectedRoadmap.modules
                .slice()
                .sort((a, b) => a.orderIndex - b.orderIndex)
                .map((mod) => {
                  const isDone = completedIds.includes(mod.id);
                  return (
                    <div key={mod.id} className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          void toggleRoadmapModule(selectedRoadmap.id, mod.id, !isDone)
                        }
                        aria-label={`Toggle completion for ${mod.title}`}
                        className={`absolute -left-6 top-5 w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                          isDone
                            ? 'bg-[#16A34A] border-[#16A34A] text-white'
                            : 'bg-white dark:bg-[#111827] border-[#CBD5E1] dark:border-[#334155] text-transparent hover:border-[#635BFF]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>

                      <div className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                            Module 0{mod.orderIndex} ·{' '}
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {mod.estimatedHours}h
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void toggleRoadmapModule(selectedRoadmap.id, mod.id, !isDone)
                            }
                            className={`text-xs font-semibold px-3 py-1 rounded-md border transition-colors ${
                              isDone
                                ? 'border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]'
                                : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] hover:border-[#635BFF] hover:text-[#635BFF]'
                            }`}
                          >
                            {isDone ? 'Completed' : 'Mark Complete'}
                          </button>
                        </div>

                        <h3 className="font-display text-base font-bold">{mod.title}</h3>
                        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{mod.summary}</p>

                        <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] text-xs">
                          <div>
                            <div className="font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1 flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5" /> Topics & Subtopics
                            </div>
                            <div className="text-[#111827] dark:text-[#F8FAFC] leading-relaxed">
                              {mod.topics.join(' · ')}
                            </div>
                          </div>
                          <div>
                            <div className="font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                              Prerequisites
                            </div>
                            <div className="text-[#64748B] dark:text-[#94A3B8]">
                              {mod.prerequisites.join(', ')}
                            </div>
                          </div>
                        </div>

                        {mod.resources.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-3 text-xs">
                            {mod.resources.map((res) =>
                              res.url.startsWith('#') ? (
                                <button
                                  key={res.label}
                                  type="button"
                                  onClick={() => navigate('sheets', { sheetId: 'sheet-blind-75' })}
                                  className="inline-flex items-center gap-1 text-[#635BFF] font-medium hover:underline"
                                >
                                  <span>{res.label}</span>
                                </button>
                              ) : (
                                <a
                                  key={res.label}
                                  href={res.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#635BFF] font-medium hover:underline"
                                >
                                  <span>
                                    {res.label} ({res.type})
                                  </span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
