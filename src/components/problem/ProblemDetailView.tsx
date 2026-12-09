import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Lightbulb,
  Play,
  RotateCcw,
  Save,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { ExecutionResult, ProgrammingLanguage } from '../../types/launchpad.ts';

export function ProblemDetailView() {
  const {
    activeProblemSlug,
    problems,
    navigate,
    session,
    userProgress,
    userBookmarks,
    userNotes,
    toggleProblemSolved,
    toggleBookmark,
    saveNote,
    showToast,
  } = useApp();

  const problem = useMemo(
    () => problems.find((p) => p.slug === activeProblemSlug) || problems[0],
    [activeProblemSlug, problems]
  );

  const [leftTab, setLeftTab] = useState<'description' | 'editorial' | 'notes'>('description');
  const [language, setLanguage] = useState<ProgrammingLanguage>(
    session?.profile.preferredLanguage || 'javascript'
  );
  const [code, setCode] = useState('');
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [localAttempts, setLocalAttempts] = useState<number>(0);

  useEffect(() => {
    if (!problem) return;
    const savedProgress = userProgress[problem.id];
    const targetLang = savedProgress?.lastLanguage || session?.profile.preferredLanguage || 'javascript';
    setLanguage(targetLang);
    setCode(
      savedProgress?.lastCode && savedProgress.lastLanguage === targetLang
        ? savedProgress.lastCode
        : problem.starterCode[targetLang]
    );
    setStdin(problem.defaultStdin || '');
    setNoteText(userNotes[problem.id]?.content || '');
    setLocalAttempts(savedProgress?.attempts || 0);
    setExecResult(null);
    setExecError(null);
    setOpenHints({});
  }, [problem?.id]);

  if (!problem) {
    return (
      <div className="p-8 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] text-center">
        <p className="text-sm text-[#64748B]">Problem not found.</p>
        <button
          type="button"
          onClick={() => navigate('sheets')}
          className="mt-3 text-sm font-semibold text-[#635BFF]"
        >
          Return to DSA Sheets
        </button>
      </div>
    );
  }

  const isSolved = Boolean(userProgress[problem.id]?.solved);
  const isBookmarked = userBookmarks.includes(problem.id);
  const related = problems.filter((p) => problem.relatedProblemSlugs.includes(p.slug));

  const handleLanguageChange = (nextLang: ProgrammingLanguage) => {
    setLanguage(nextLang);
    setCode(problem.starterCode[nextLang]);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${code.slice(0, start)}  ${code.slice(end)}`;
      setCode(updated);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const handleRunCode = async () => {
    setRunning(true);
    setExecError(null);
    setExecResult(null);

    if (session) {
      try {
        await apiFetch('/api/progress/problem', {
          method: 'POST',
          body: JSON.stringify({
            problemId: problem.id,
            incrementAttempt: true,
            language,
            code,
          }),
        });
        setLocalAttempts((a) => a + 1);
      } catch {
        // non-blocking attempt tracking
      }
    } else {
      setLocalAttempts((a) => a + 1);
    }

    try {
      const result = await apiFetch<ExecutionResult>('/api/execute', {
        method: 'POST',
        body: JSON.stringify({
          language,
          sourceCode: code,
          stdin,
        }),
      });
      setExecResult(result);
    } catch (err) {
      setExecError(err instanceof Error ? err.message : 'Code execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleSaveNote = async () => {
    setSavingNote(true);
    try {
      await saveNote(problem.id, noteText);
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Problem Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
        <div className="space-y-1 min-w-0">
          <button
            type="button"
            onClick={() => navigate('sheets')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sheets</span>
          </button>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight truncate">
            {problem.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            <span
              className={`font-semibold ${
                problem.difficulty === 'Easy'
                  ? 'text-[#16A34A]'
                  : problem.difficulty === 'Medium'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {problem.difficulty}
            </span>
            <span>·</span>
            <span>{problem.topicTags.join(' / ')}</span>
            {problem.companies.length > 0 && (
              <>
                <span>·</span>
                <span>Asked by {problem.companies.slice(0, 4).join(', ')}</span>
              </>
            )}
            <span>·</span>
            <span className="font-mono">Attempts: {localAttempts}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void toggleBookmark(problem.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              isBookmarked
                ? 'border-[#635BFF] bg-[#635BFF]/10 text-[#635BFF]'
                : 'border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>
          <button
            type="button"
            onClick={() => void toggleProblemSolved(problem.id, !isSolved)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              isSolved
                ? 'bg-[#16A34A] text-white'
                : 'bg-[#635BFF] hover:bg-[#5249F5] text-white'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isSolved ? 'Solved' : 'Mark as Solved'}</span>
          </button>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Problem Statement, Editorial & Notes */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden">
          <div className="flex border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19]">
            {(['description', 'editorial', 'notes'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLeftTab(tab)}
                className={`flex-1 py-3 px-3 text-xs font-semibold capitalize border-b-2 transition-colors ${
                  leftTab === tab
                    ? 'border-[#635BFF] text-[#635BFF] bg-white dark:bg-[#111827]'
                    : 'border-transparent text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {tab === 'notes' ? 'Personal Notes' : tab}
              </button>
            ))}
          </div>

          <div className="p-5 sm:p-6 space-y-6 max-h-[75vh] overflow-y-auto">
            {leftTab === 'description' && (
              <>
                <p className="text-sm leading-relaxed text-[#111827] dark:text-[#F8FAFC]">
                  {problem.statement}
                </p>

                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Examples
                  </div>
                  {problem.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B] font-mono text-xs space-y-1"
                    >
                      <div>
                        <span className="text-[#64748B]">Input: </span>
                        <span>{ex.input}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B]">Output: </span>
                        <span className="text-[#16A34A] font-semibold">{ex.output}</span>
                      </div>
                      {ex.explanation && (
                        <div className="text-[#64748B] pt-1 font-sans">{ex.explanation}</div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Constraints
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {problem.constraints.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>

                {problem.hints.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                    <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      Hints
                    </div>
                    {problem.hints.map((hint, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                          className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/40"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                            Hint {idx + 1}
                          </span>
                          {openHints[idx] ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {openHints[idx] && (
                          <div className="px-3 pb-3 pt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {hint}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {related.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                    <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      Related Problems
                    </div>
                    <div className="space-y-1.5">
                      {related.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => navigate('problem', { problemSlug: rel.slug })}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] hover:border-[#635BFF] border border-[#E2E8F0] dark:border-[#1E293B] text-xs font-medium transition-colors"
                        >
                          <span>{rel.title}</span>
                          <span className="text-[#64748B]">{rel.difficulty}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {leftTab === 'editorial' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
                    <div className="text-[#64748B]">Time Complexity</div>
                    <div className="font-mono font-semibold mt-1">{problem.resources.timeComplexity}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
                    <div className="text-[#64748B]">Space Complexity</div>
                    <div className="font-mono font-semibold mt-1">{problem.resources.spaceComplexity}</div>
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-sm font-semibold mb-2">Approach Walkthrough</h3>
                  <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {problem.resources.editorialMarkdown}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5 text-xs">
                  <div className="font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    External Learning Links
                  </div>
                  {problem.resources.isVerifiedProblemUrl ? (
                    <a
                      href={problem.resources.problemUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#635BFF]"
                    >
                      <span>Practice on {problem.platform}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#635BFF]" />
                    </a>
                  ) : (
                    <div className="p-2.5 rounded-lg border border-dashed border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B]">
                      Problem URL Placeholder — Configure verified link in Admin Panel.
                    </div>
                  )}

                  {problem.resources.isVerifiedVideoUrl ? (
                    <a
                      href={problem.resources.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#635BFF]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Video className="w-3.5 h-3.5 text-[#635BFF]" />
                        Video Explanation
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#635BFF]" />
                    </a>
                  ) : (
                    <div className="p-2.5 rounded-lg border border-dashed border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B]">
                      Video Solution Placeholder — Configure verified video link in Admin Panel.
                    </div>
                  )}
                </div>
              </div>
            )}

            {leftTab === 'notes' && (
              <div className="space-y-4">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Record your key insight, bug traps, or revision reminders for {problem.title}.
                </p>
                <textarea
                  rows={10}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Write your approach notes here..."
                  className="w-full p-3 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm focus:outline-none focus:border-[#635BFF]"
                />
                <button
                  type="button"
                  disabled={savingNote}
                  onClick={() => void handleSaveNote()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-xs font-semibold transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingNote ? 'Saving...' : 'Save Notes'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Embedded Coding Sandbox (Judge0 Proxy) */}
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as ProgrammingLanguage)}
                aria-label="Select programming language"
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] text-xs font-semibold focus:outline-none focus:border-[#635BFF]"
              >
                <option value="javascript">JavaScript (Node.js)</option>
                <option value="python">Python 3</option>
                <option value="cpp">C++ (GCC)</option>
                <option value="java">Java (OpenJDK)</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  setCode(problem.starterCode[language]);
                  showToast('Reset to starter template.', 'info');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] text-xs text-[#64748B] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <button
              type="button"
              disabled={running}
              onClick={() => void handleRunCode()}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? 'Running in Judge0...' : 'Run Code'}</span>
            </button>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleEditorKeyDown}
            spellCheck={false}
            rows={16}
            aria-label="Code editor"
            className="w-full p-4 font-mono text-[13px] leading-relaxed bg-[#0F172A] text-slate-100 focus:outline-none resize-y min-h-[320px]"
          />

          <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Custom Stdin Input
              </label>
              <textarea
                rows={2}
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Optional stdin lines passed to your program..."
                className="w-full p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] font-mono text-xs focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            {execError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                {execError}
              </div>
            )}

            {execResult && (
              <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B] space-y-2 font-mono text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="font-semibold text-[#16A34A]">{execResult.statusDescription}</span>
                  <span className="text-[#64748B] tabular-nums">
                    {execResult.time ? `${execResult.time}s` : '—'} ·{' '}
                    {execResult.memory ? `${execResult.memory} KB` : '—'}
                  </span>
                </div>
                {execResult.compileOutput && (
                  <div>
                    <div className="text-amber-600 dark:text-amber-400 font-semibold">Compiler Output:</div>
                    <pre className="whitespace-pre-wrap mt-1 text-rose-600 dark:text-rose-400">
                      {execResult.compileOutput}
                    </pre>
                  </div>
                )}
                {execResult.stderr && (
                  <div>
                    <div className="text-rose-600 dark:text-rose-400 font-semibold">Stderr:</div>
                    <pre className="whitespace-pre-wrap mt-1 text-rose-600 dark:text-rose-400">
                      {execResult.stderr}
                    </pre>
                  </div>
                )}
                <div>
                  <div className="text-[#64748B] font-semibold">Stdout:</div>
                  <pre className="whitespace-pre-wrap mt-1 text-[#111827] dark:text-[#F8FAFC]">
                    {execResult.stdout || '(empty output)'}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
