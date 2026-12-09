import { useState } from 'react';
import { Building2, CheckCircle2, ChevronDown, ChevronRight, HelpCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { APTITUDE_QUIZ, COMPANY_GUIDES, PLACEMENT_TOPICS } from '../../data/placementData.ts';

const SECTIONS = [
  'All',
  'DSA',
  'Operating Systems',
  'DBMS',
  'Computer Networks',
  'OOP',
  'SQL',
  'Aptitude',
  'Logical Reasoning',
  'Technical Interview',
  'HR Interview',
] as const;

export function PlacementPrepView() {
  const { session, togglePlacementTopic, navigate } = useApp();
  const [activeTab, setActiveTab] = useState<'subjects' | 'quiz' | 'companies'>('subjects');
  const [sectionFilter, setSectionFilter] = useState<string>('All');
  const [openQuestions, setOpenQuestions] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const completedSet = new Set(session?.completedPlacementTopics || []);

  const visibleTopics = PLACEMENT_TOPICS.filter(
    (t) => sectionFilter === 'All' || t.section === sectionFilter
  );

  const toggleQa = (key: string) => {
    setOpenQuestions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Placement Preparation</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Core CS subjects, SQL, Aptitude, Technical & HR guides, and company-specific interview playbooks.
          </p>
        </div>

        <div className="flex gap-1 p-1 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] self-start sm:self-auto">
          {[
            { id: 'subjects', label: 'Core CS & Guides' },
            { id: 'quiz', label: 'Aptitude & CS Quiz' },
            { id: 'companies', label: 'Company Guides' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as 'subjects' | 'quiz' | 'companies')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-[#635BFF] text-white'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'subjects' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  sectionFilter === sec
                    ? 'bg-[#635BFF]/10 border-[#635BFF] text-[#635BFF]'
                    : 'bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {visibleTopics.map((topic) => {
              const reviewed = completedSet.has(topic.id);
              return (
                <div
                  key={topic.id}
                  className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#635BFF]">{topic.section}</span>
                      <button
                        type="button"
                        onClick={() => void togglePlacementTopic(topic.id, !reviewed)}
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border transition-colors ${
                          reviewed
                            ? 'border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]'
                            : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B]'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{reviewed ? 'Reviewed' : 'Mark Reviewed'}</span>
                      </button>
                    </div>

                    <h2 className="font-display text-lg font-bold">{topic.title}</h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{topic.summary}</p>

                    <ul className="space-y-1.5 text-xs text-[#111827] dark:text-[#F8FAFC] list-disc pl-4">
                      {topic.keyPoints.map((pt, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2">
                    <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      Interview Questions
                    </div>
                    {topic.interviewQuestions.map((qa, qIdx) => {
                      const k = `${topic.id}-${qIdx}`;
                      const isOpen = Boolean(openQuestions[k]);
                      return (
                        <div
                          key={k}
                          className="rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => toggleQa(k)}
                            className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs font-medium hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/40"
                          >
                            <span>{qa.q}</span>
                            {isOpen ? (
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                            )}
                          </button>
                          {isOpen && (
                            <div className="px-3 pb-3 pt-1 text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                              {qa.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'quiz' && (
        <div className="space-y-4 max-w-3xl">
          {APTITUDE_QUIZ.map((q, idx) => {
            const picked = quizAnswers[q.id];
            const answered = picked !== undefined;
            const correct = picked === q.correctIndex;
            return (
              <div
                key={q.id}
                className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4"
              >
                <div className="text-xs font-semibold text-[#635BFF]">
                  Question {idx + 1} · {q.category}
                </div>
                <p className="text-sm font-medium">{q.question}</p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = picked === optIdx;
                    const isRight = q.correctIndex === optIdx;
                    let cls =
                      'border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] hover:border-[#635BFF]';
                    if (answered) {
                      if (isRight) cls = 'border-[#16A34A] bg-[#16A34A]/10 text-[#16A34A]';
                      else if (isPicked) cls = 'border-rose-500 bg-rose-500/10 text-rose-600';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`p-3 rounded-lg border text-left text-xs font-medium transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8] pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className={`font-semibold ${correct ? 'text-[#16A34A]' : 'text-rose-600'}`}>
                      {correct ? 'Correct: ' : 'Explanation: '}
                    </span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'companies' && (
        <div className="grid md:grid-cols-2 gap-5">
          {COMPANY_GUIDES.map((guide) => (
            <div
              key={guide.company}
              className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#635BFF]" />
                    <h2 className="font-display text-lg font-bold">{guide.company}</h2>
                  </div>
                  <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    {guide.difficultyBand}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Hiring Rounds
                  </div>
                  <div className="text-xs text-[#111827] dark:text-[#F8FAFC]">
                    {guide.rounds.join(' → ')}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Key Focus Areas
                  </div>
                  <div className="text-xs text-[#111827] dark:text-[#F8FAFC]">
                    {guide.focusAreas.join(' · ')}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs text-[#64748B] dark:text-[#94A3B8] flex items-start gap-2">
                  <HelpCircle className="w-4 h-4 text-[#635BFF] shrink-0 mt-0.5" />
                  <span>{guide.preparationTip}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('practice')}
                className="text-left text-xs font-semibold text-[#635BFF] hover:underline pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]"
              >
                Practice {guide.company} Coding Questions →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
