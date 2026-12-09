import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderPlus,
  Plus,
  Search,
  StickyNote,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { Difficulty, Problem } from '../../types/launchpad.ts';

export function SheetsView() {
  const {
    sheets,
    topics,
    problems,
    activeSheetId,
    navigate,
    session,
    userProgress,
    userBookmarks,
    userNotes,
    toggleProblemSolved,
    toggleBookmark,
    saveNote,
    refreshAll,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Solved' | 'Unsolved' | 'Bookmarked'>('All');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});

  // Custom sheet modal
  const [createOpen, setCreateOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [selectedProblemIds, setSelectedProblemIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  // Quick personal note modal
  const [noteProblem, setNoteProblem] = useState<Problem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Add to custom sheet dropdown
  const [addingProblemId, setAddingProblemId] = useState<string | null>(null);

  const currentSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) || sheets[0],
    [activeSheetId, sheets]
  );

  const customSheets = useMemo(
    () => sheets.filter((s) => s.category === 'Custom'),
    [sheets]
  );

  const sheetTopics = useMemo(() => {
    if (!currentSheet) return [];
    return topics
      .filter((t) => t.sheetId === currentSheet.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }, [currentSheet, topics]);

  const sheetProblems = useMemo(() => {
    if (!currentSheet) return [];
    return problems.filter((p) => p.sheetMappings.some((m) => m.sheetId === currentSheet.id));
  }, [currentSheet, problems]);

  const stats = useMemo(() => {
    const total = sheetProblems.length;
    const solved = sheetProblems.filter((p) => userProgress[p.id]?.solved).length;
    const easy = sheetProblems.filter((p) => p.difficulty === 'Easy').length;
    const medium = sheetProblems.filter((p) => p.difficulty === 'Medium').length;
    const hard = sheetProblems.filter((p) => p.difficulty === 'Hard').length;
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    return { total, solved, easy, medium, hard, pct };
  }, [sheetProblems, userProgress]);

  const filterProblem = (p: Problem) => {
    if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
    const isSolved = Boolean(userProgress[p.id]?.solved);
    const isBookmarked = userBookmarks.includes(p.id);
    if (statusFilter === 'Solved' && !isSolved) return false;
    if (statusFilter === 'Unsolved' && isSolved) return false;
    if (statusFilter === 'Bookmarked' && !isBookmarked) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hit =
        p.title.toLowerCase().includes(q) ||
        p.topicTags.some((t) => t.toLowerCase().includes(q)) ||
        p.platform.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  };

  const toggleTopic = (topicId: string) => {
    setExpandedTopics((prev) => ({
      ...prev,
      [topicId]: prev[topicId] === undefined ? false : !prev[topicId],
    }));
  };

  const isTopicExpanded = (topicId: string, idx: number) => {
    if (searchQuery.trim() || difficultyFilter !== 'All' || statusFilter !== 'All' || topicFilter !== 'All') {
      return true;
    }
    if (expandedTopics[topicId] !== undefined) return expandedTopics[topicId];
    return idx < 3; // first 3 topics open by default for fast scanning
  };

  const handleCreateCustomSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      navigate('auth', { authMode: 'login' });
      return;
    }
    setCreating(true);
    try {
      const res = await apiFetch<{ sheet: { id: string } }>('/api/sheets/custom', {
        method: 'POST',
        body: JSON.stringify({
          title: customTitle,
          description: customDesc,
          problemIds: selectedProblemIds,
        }),
      });
      await refreshAll();
      navigate('sheets', { sheetId: res.sheet.id });
      setCreateOpen(false);
      setCustomTitle('');
      setCustomDesc('');
      setSelectedProblemIds([]);
      showToast('Custom DSA sheet created.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create sheet.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCustomSheet = async (sheetId: string) => {
    try {
      await apiFetch(`/api/sheets/custom/${sheetId}`, { method: 'DELETE' });
      await refreshAll();
      navigate('sheets', { sheetId: 'sheet-striver-a2z' });
      showToast('Custom sheet deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete sheet.', 'error');
    }
  };

  const handleAddToCustomSheet = async (targetSheetId: string, problemId: string) => {
    try {
      await apiFetch(`/api/sheets/custom/${targetSheetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ addProblemId: problemId }),
      });
      await refreshAll();
      setAddingProblemId(null);
      showToast('Problem added to custom sheet.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add problem.', 'error');
    }
  };

  const openQuickNote = (prob: Problem) => {
    if (!session) {
      navigate('auth', { authMode: 'login' });
      showToast('Sign in to write personal notes.', 'info');
      return;
    }
    setNoteProblem(prob);
    setNoteDraft(userNotes[prob.id]?.content || '');
  };

  const handleSaveQuickNote = async () => {
    if (!noteProblem) return;
    setSavingNote(true);
    try {
      await saveNote(noteProblem.id, noteDraft);
      setNoteProblem(null);
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Custom Sheet CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">DSA Sheets</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Structured problem sets organized by topic with difficulty filters, bookmarks, and personal notes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!session) {
              navigate('auth', { authMode: 'login' });
              showToast('Sign in to create custom DSA sheets.', 'info');
              return;
            }
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Custom Sheet</span>
        </button>
      </div>

      {/* Sheet Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {sheets.map((sheet) => {
          const active = currentSheet?.id === sheet.id;
          return (
            <button
              key={sheet.id}
              type="button"
              onClick={() => {
                navigate('sheets', { sheetId: sheet.id });
                setTopicFilter('All');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#635BFF] border-[#635BFF] text-white'
                  : 'bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {sheet.title}
              {sheet.category === 'Custom' ? ' (Custom)' : ''}
            </button>
          );
        })}
      </div>

      {/* Sheet Summary Card */}
      {currentSheet && (
        <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                <span>{currentSheet.category} Sheet</span>
                <span>·</span>
                <span>{sheetTopics.length} Topics</span>
                <span>·</span>
                <span>Est. {currentSheet.estimatedHours} hours</span>
              </div>
              <div className="flex items-center gap-3">
                <h2 className="font-display text-xl font-bold">{currentSheet.title}</h2>
                {currentSheet.category === 'Custom' && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteCustomSheet(currentSheet.id)}
                    className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{currentSheet.description}</p>
            </div>

            <div className="flex items-center gap-6 shrink-0 tabular-nums">
              <div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Progress</div>
                <div className="font-display text-2xl font-bold">
                  {stats.solved} / {stats.total}
                </div>
                <div className="text-xs text-[#16A34A] font-medium">{stats.pct}% completed</div>
              </div>
              <div className="border-l border-[#E2E8F0] dark:border-[#1E293B] pl-5 text-xs space-y-1">
                <div className="text-[#16A34A] font-medium">Easy: {stats.easy}</div>
                <div className="text-amber-600 dark:text-amber-400 font-medium">Medium: {stats.medium}</div>
                <div className="text-rose-600 dark:text-rose-400 font-medium">Hard: {stats.hard}</div>
              </div>
            </div>
          </div>

          <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-[#1E293B] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#635BFF] transition-all"
              style={{ width: `${stats.pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter problems by name, topic, or platform..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-sm focus:outline-none focus:border-[#635BFF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as 'All' | Difficulty)}
            aria-label="Filter by difficulty"
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium focus:outline-none focus:border-[#635BFF]"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | 'Solved' | 'Unsolved' | 'Bookmarked')
            }
            aria-label="Filter by completion status"
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium focus:outline-none focus:border-[#635BFF]"
          >
            <option value="All">All Statuses</option>
            <option value="Solved">Solved</option>
            <option value="Unsolved">Unsolved</option>
            <option value="Bookmarked">Bookmarked</option>
          </select>

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Filter by topic"
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-medium max-w-[200px] focus:outline-none focus:border-[#635BFF]"
          >
            <option value="All">All Topics ({sheetTopics.length})</option>
            {sheetTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.orderIndex}. {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Expandable Topic Accordions */}
      <div className="space-y-3">
        {sheetTopics
          .filter((t) => topicFilter === 'All' || t.id === topicFilter)
          .map((topic, idx) => {
            const topicProblemsAll = sheetProblems.filter((p) =>
              p.sheetMappings.some((m) => m.sheetId === currentSheet?.id && m.topicId === topic.id)
            );
            const topicProblems = topicProblemsAll.filter(filterProblem);
            const solvedInTopic = topicProblemsAll.filter((p) => userProgress[p.id]?.solved).length;
            const expanded = isTopicExpanded(topic.id, idx);

            if (
              (searchQuery.trim() || difficultyFilter !== 'All' || statusFilter !== 'All') &&
              topicProblems.length === 0
            ) {
              return null;
            }

            return (
              <div
                key={topic.id}
                className="rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleTopic(topic.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {expanded ? (
                      <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-display text-sm sm:text-base font-semibold truncate">
                        {topic.orderIndex}. {topic.title}
                      </div>
                      {topic.description && (
                        <div className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                          {topic.description}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {solvedInTopic} / {topicProblemsAll.length}
                    </span>
                    <div className="hidden sm:block w-20 h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full bg-[#16A34A]"
                        style={{
                          width: `${
                            topicProblemsAll.length > 0
                              ? Math.round((solvedInTopic / topicProblemsAll.length) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-[#E2E8F0] dark:border-[#1E293B]">
                    {topicProblems.length === 0 ? (
                      <div className="px-5 py-6 text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center justify-between">
                        <span>No problems currently mapped to this topic. Maintainers can add problems in Admin.</span>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                              <th className="py-2.5 px-4 w-12">Done</th>
                              <th className="py-2.5 px-4">Problem</th>
                              <th className="py-2.5 px-4">Difficulty</th>
                              <th className="py-2.5 px-4 hidden md:table-cell">Platform & Links</th>
                              <th className="py-2.5 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
                            {topicProblems.map((prob) => {
                              const isSolved = Boolean(userProgress[prob.id]?.solved);
                              const isBookmarked = userBookmarks.includes(prob.id);
                              const hasNote = Boolean(userNotes[prob.id]?.content?.trim());

                              return (
                                <tr
                                  key={prob.id}
                                  className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/30 transition-colors"
                                >
                                  <td className="py-3 px-4">
                                    <button
                                      type="button"
                                      onClick={() => void toggleProblemSolved(prob.id, !isSolved)}
                                      aria-label={`Mark ${prob.title} as ${isSolved ? 'unsolved' : 'solved'}`}
                                      className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                                        isSolved
                                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                                          : 'border-[#CBD5E1] dark:border-[#334155] hover:border-[#635BFF]'
                                      }`}
                                    >
                                      {isSolved && <Check className="w-3.5 h-3.5" />}
                                    </button>
                                  </td>
                                  <td className="py-3 px-4">
                                    <button
                                      type="button"
                                      onClick={() => navigate('problem', { problemSlug: prob.slug })}
                                      className="font-medium text-left hover:text-[#635BFF] transition-colors"
                                    >
                                      {prob.title}
                                    </button>
                                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                                      {prob.topicTags.slice(0, 3).join(' · ')}
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 whitespace-nowrap">
                                    <span
                                      className={`text-xs font-semibold ${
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
                                  <td className="py-3 px-4 hidden md:table-cell">
                                    <div className="flex items-center gap-3 text-xs">
                                      {prob.resources.isVerifiedProblemUrl ? (
                                        <a
                                          href={prob.resources.problemUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 text-[#635BFF] hover:underline"
                                        >
                                          <span>{prob.platform}</span>
                                          <ExternalLink className="w-3 h-3" />
                                        </a>
                                      ) : (
                                        <span className="text-[#64748B] dark:text-[#94A3B8]">
                                          {prob.platform} (Placeholder URL)
                                        </span>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => navigate('problem', { problemSlug: prob.slug })}
                                        title="Built-in editorial"
                                        className="inline-flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
                                      >
                                        <FileText className="w-3.5 h-3.5" />
                                        <span>Editorial</span>
                                      </button>

                                      {prob.resources.isVerifiedVideoUrl ? (
                                        <a
                                          href={prob.resources.videoUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 text-[#635BFF] hover:underline"
                                        >
                                          <Video className="w-3.5 h-3.5" />
                                          <span>Video</span>
                                        </a>
                                      ) : (
                                        <span
                                          title="Video link not configured yet"
                                          className="inline-flex items-center gap-1 text-[#94A3B8] dark:text-[#64748B]"
                                        >
                                          <Video className="w-3.5 h-3.5" />
                                          <span>Video placeholder</span>
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5 relative">
                                      <button
                                        type="button"
                                        onClick={() => void toggleBookmark(prob.id)}
                                        aria-label="Toggle bookmark"
                                        className={`p-1.5 rounded-md transition-colors ${
                                          isBookmarked
                                            ? 'text-[#635BFF] bg-[#635BFF]/10'
                                            : 'text-[#64748B] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                                        }`}
                                      >
                                        <Bookmark className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openQuickNote(prob)}
                                        aria-label="Personal notes"
                                        className={`p-1.5 rounded-md transition-colors ${
                                          hasNote
                                            ? 'text-[#16A34A] bg-[#16A34A]/10'
                                            : 'text-[#64748B] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                                        }`}
                                      >
                                        <StickyNote className="w-4 h-4" />
                                      </button>
                                      {customSheets.length > 0 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setAddingProblemId(
                                              addingProblemId === prob.id ? null : prob.id
                                            )
                                          }
                                          title="Add to custom sheet"
                                          aria-label="Add to custom sheet"
                                          className="p-1.5 rounded-md text-[#64748B] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
                                        >
                                          <FolderPlus className="w-4 h-4" />
                                        </button>
                                      )}

                                      {addingProblemId === prob.id && (
                                        <div className="absolute right-0 top-9 z-20 w-48 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] shadow-lg p-1.5 text-left">
                                          <div className="px-2 py-1 text-[11px] font-semibold text-[#64748B]">
                                            Add to sheet
                                          </div>
                                          {customSheets.map((cs) => (
                                            <button
                                              key={cs.id}
                                              type="button"
                                              onClick={() =>
                                                void handleAddToCustomSheet(cs.id, prob.id)
                                              }
                                              className="w-full text-left px-2 py-1.5 text-xs rounded hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] truncate"
                                            >
                                              {cs.title}
                                            </button>
                                          ))}
                                        </div>
                                      )}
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
                )}
              </div>
            );
          })}
      </div>

      {/* Create Custom Sheet Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Create Custom DSA Sheet</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="p-1 text-[#64748B]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCustomSheet} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Sheet Title</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Amazon Weekend Revision"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Description</label>
                <input
                  type="text"
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Focused problems for upcoming interviews"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Select Initial Problems ({selectedProblemIds.length} selected)
                </label>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {problems.map((p) => {
                    const checked = selectedProblemIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className="flex items-center gap-3 px-3 py-2 text-xs cursor-pointer hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/40"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedProblemIds((prev) =>
                              checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                            )
                          }
                        />
                        <span className="flex-1 font-medium truncate">{p.title}</span>
                        <span className="text-[#64748B]">{p.difficulty}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-lg bg-[#635BFF] text-white text-xs font-semibold"
                >
                  {creating ? 'Creating...' : 'Create Sheet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Notes Modal */}
      {noteProblem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
          onClick={() => setNoteProblem(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold truncate">
                Notes · {noteProblem.title}
              </h3>
              <button type="button" onClick={() => setNoteProblem(null)} className="p-1 text-[#64748B]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={6}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write intuition, edge cases, and complexity takeaways..."
              className="w-full p-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm focus:outline-none focus:border-[#635BFF]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteProblem(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingNote}
                onClick={() => void handleSaveQuickNote()}
                className="px-4 py-2 rounded-lg bg-[#635BFF] text-white text-xs font-semibold"
              >
                {savingNote ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
