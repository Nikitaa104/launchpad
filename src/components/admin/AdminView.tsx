import React, { useEffect, useState } from 'react';
import { Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { AuthSessionUser, Difficulty, Platform } from '../../types/launchpad.ts';

interface AdminAnalytics {
  totalUsers: number;
  totalProblems: number;
  totalSheets: number;
  totalRoadmaps: number;
  totalSolves: number;
  users: Array<{
    id: string;
    email: string;
    name: string;
    role: 'student' | 'admin';
    college: string;
    streak: number;
    solvedCount: number;
    createdAt: string;
  }>;
}

export function AdminView() {
  const { session, setSessionDirect, sheets, topics, problems, roadmaps, refreshAll, showToast } =
    useApp();

  const [adminStatus, setAdminStatus] = useState<{ hasAdmin: boolean; envConfigured: boolean } | null>(
    null
  );
  const [passcode, setPasscode] = useState('');
  const [claiming, setClaiming] = useState(false);

  const [tab, setTab] = useState<'analytics' | 'problems' | 'sheets' | 'roadmaps' | 'users'>(
    'analytics'
  );
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);

  // Add problem form
  const [probTitle, setProbTitle] = useState('');
  const [probDifficulty, setProbDifficulty] = useState<Difficulty>('Medium');
  const [probPlatform, setProbPlatform] = useState<Platform>('LeetCode');
  const [probTopics, setProbTopics] = useState('Arrays, Dynamic Programming');
  const [probCompanies, setProbCompanies] = useState('Google, Amazon');
  const [probUrl, setProbUrl] = useState('');
  const [probVideoUrl, setProbVideoUrl] = useState('');
  const [probStatement, setProbStatement] = useState('');
  const [probSheetId, setProbSheetId] = useState('');
  const [probTopicId, setProbTopicId] = useState('');

  // Add sheet & topic form
  const [sheetTitle, setSheetTitle] = useState('');
  const [sheetDesc, setSheetDesc] = useState('');
  const [sheetHours, setSheetHours] = useState(40);
  const [topicSheetId, setTopicSheetId] = useState('sheet-striver-a2z');
  const [topicTitle, setTopicTitle] = useState('');

  // Add roadmap form
  const [rmTitle, setRmTitle] = useState('');
  const [rmCategory, setRmCategory] = useState<'DSA' | 'Language' | 'Development' | 'Specialized' | 'Interview'>('Specialized');
  const [rmDesc, setRmDesc] = useState('');
  const [rmWeeks, setRmWeeks] = useState(8);
  const [rmModuleTitle, setRmModuleTitle] = useState('');
  const [rmModuleSummary, setRmModuleSummary] = useState('');

  useEffect(() => {
    void apiFetch<{ hasAdmin: boolean; envConfigured: boolean }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => setAdminStatus(null));
  }, []);

  const loadAnalytics = async () => {
    try {
      const data = await apiFetch<AdminAnalytics>('/api/admin/analytics');
      setAnalytics(data);
    } catch {
      // handled by RBAC gate
    }
  };

  useEffect(() => {
    if (session?.user.role === 'admin') {
      void loadAnalytics();
    }
  }, [session?.user.role]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaiming(true);
    try {
      const res = await apiFetch<{ session: AuthSessionUser }>('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      setSessionDirect(res.session);
      setPasscode('');
      showToast('Admin access granted.', 'success');
      await loadAnalytics();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Admin verification failed.', 'error');
    } finally {
      setClaiming(false);
    }
  };

  if (!session) return null;

  if (session.user.role !== 'admin') {
    const firstRunSetup = adminStatus && !adminStatus.hasAdmin && !adminStatus.envConfigured;
    return (
      <div className="max-w-md mx-auto py-12">
        <div className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4">
          <div className="flex items-center gap-2 text-[#635BFF]">
            <ShieldCheck className="w-5 h-5" />
            <h1 className="font-display text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
              {firstRunSetup ? 'Set Up Admin Access' : 'Admin Verification'}
            </h1>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            {firstRunSetup
              ? 'No administrator passcode has been claimed yet. Choose an admin passcode (minimum 4 characters) to claim the Admin Console for your account.'
              : 'Enter the configured administrator passcode to access curriculum and user management.'}
          </p>
          <form onSubmit={handleClaimAdmin} className="space-y-3">
            <input
              type="password"
              required
              minLength={4}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={firstRunSetup ? 'Create admin passcode' : 'Enter admin passcode'}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
            />
            <button
              type="submit"
              disabled={claiming}
              className="w-full py-2.5 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-xs font-semibold"
            >
              {claiming
                ? 'Verifying...'
                : firstRunSetup
                ? 'Claim Admin Console'
                : 'Unlock Admin Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleAddProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/problems', {
        method: 'POST',
        body: JSON.stringify({
          title: probTitle,
          difficulty: probDifficulty,
          platform: probPlatform,
          topicTags: probTopics.split(',').map((s) => s.trim()).filter(Boolean),
          companies: probCompanies.split(',').map((s) => s.trim()).filter(Boolean),
          problemUrl: probUrl || undefined,
          videoUrl: probVideoUrl || undefined,
          statement: probStatement,
          sheetId: probSheetId || undefined,
          topicId: probTopicId || undefined,
        }),
      });
      setProbTitle('');
      setProbStatement('');
      setProbUrl('');
      setProbVideoUrl('');
      await refreshAll();
      await loadAnalytics();
      showToast('Problem added to catalog.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create problem.', 'error');
    }
  };

  const handleDeleteProblem = async (id: string) => {
    try {
      await apiFetch(`/api/admin/problems/${id}`, { method: 'DELETE' });
      await refreshAll();
      await loadAnalytics();
      showToast('Problem deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleAddSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/sheets', {
        method: 'POST',
        body: JSON.stringify({ title: sheetTitle, description: sheetDesc, estimatedHours: sheetHours }),
      });
      setSheetTitle('');
      setSheetDesc('');
      await refreshAll();
      await loadAnalytics();
      showToast('Official DSA sheet created.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create sheet.', 'error');
    }
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/topics', {
        method: 'POST',
        body: JSON.stringify({ sheetId: topicSheetId, title: topicTitle }),
      });
      setTopicTitle('');
      await refreshAll();
      showToast('Topic added to sheet.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add topic.', 'error');
    }
  };

  const handleAddRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/roadmaps', {
        method: 'POST',
        body: JSON.stringify({
          title: rmTitle,
          category: rmCategory,
          description: rmDesc,
          estimatedWeeks: rmWeeks,
          level: 'Intermediate',
          moduleTitle: rmModuleTitle,
          moduleSummary: rmModuleSummary,
        }),
      });
      setRmTitle('');
      setRmDesc('');
      setRmModuleTitle('');
      setRmModuleSummary('');
      await refreshAll();
      await loadAnalytics();
      showToast('Roadmap published.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create roadmap.', 'error');
    }
  };

  const handleToggleRole = async (userId: string, nextRole: 'student' | 'admin') => {
    try {
      await apiFetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      await loadAnalytics();
      showToast('User role updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update role.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Admin Console</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Manage DSA sheets, topics, coding problems, roadmaps, and user roles.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]">
          {(['analytics', 'problems', 'sheets', 'roadmaps', 'users'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
                tab === t
                  ? 'bg-[#635BFF] text-white'
                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'analytics' && analytics && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Users', val: analytics.totalUsers },
            { label: 'DSA Sheets', val: analytics.totalSheets },
            { label: 'Coding Problems', val: analytics.totalProblems },
            { label: 'Roadmaps', val: analytics.totalRoadmaps },
            { label: 'Logged Solves', val: analytics.totalSolves },
          ].map((card) => (
            <div
              key={card.label}
              className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B]"
            >
              <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">{card.label}</div>
              <div className="font-display text-2xl font-bold mt-1.5 tabular-nums">{card.val}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'problems' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddProblem}
            className="lg:col-span-5 p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3"
          >
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#635BFF]" />
              <span>Add Coding Problem</span>
            </h2>
            <input
              type="text"
              required
              value={probTitle}
              onChange={(e) => setProbTitle(e.target.value)}
              placeholder="Problem title"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={probDifficulty}
                onChange={(e) => setProbDifficulty(e.target.value as Difficulty)}
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <select
                value={probPlatform}
                onChange={(e) => setProbPlatform(e.target.value as Platform)}
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
              >
                <option value="LeetCode">LeetCode</option>
                <option value="GeeksforGeeks">GeeksforGeeks</option>
                <option value="CodeStudio">CodeStudio</option>
                <option value="Launchpad">Launchpad</option>
              </select>
            </div>
            <input
              type="text"
              value={probTopics}
              onChange={(e) => setProbTopics(e.target.value)}
              placeholder="Topics (comma separated)"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <input
              type="text"
              value={probCompanies}
              onChange={(e) => setProbCompanies(e.target.value)}
              placeholder="Companies (comma separated)"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={probSheetId}
                onChange={(e) => {
                  setProbSheetId(e.target.value);
                  setProbTopicId('');
                }}
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
              >
                <option value="">Map to Sheet (Optional)</option>
                {sheets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              <select
                value={probTopicId}
                onChange={(e) => setProbTopicId(e.target.value)}
                disabled={!probSheetId}
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
              >
                <option value="">Select Topic</option>
                {topics
                  .filter((t) => t.sheetId === probSheetId)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
              </select>
            </div>
            <input
              type="url"
              value={probUrl}
              onChange={(e) => setProbUrl(e.target.value)}
              placeholder="Verified Problem URL (https://...)"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <input
              type="url"
              value={probVideoUrl}
              onChange={(e) => setProbVideoUrl(e.target.value)}
              placeholder="Verified Video URL (https://...)"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <textarea
              required
              minLength={10}
              rows={4}
              value={probStatement}
              onChange={(e) => setProbStatement(e.target.value)}
              placeholder="Problem statement..."
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-[#635BFF] text-white text-xs font-semibold"
            >
              Publish Problem
            </button>
          </form>

          <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] text-xs font-semibold">
              Catalog Problems ({problems.length})
            </div>
            <div className="max-h-[560px] overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {problems.map((p) => (
                <div key={p.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{p.title}</div>
                    <div className="text-[#64748B] truncate">
                      {p.difficulty} · {p.platform} · {p.topicTags.join(', ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteProblem(p.id)}
                    aria-label={`Delete ${p.title}`}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'sheets' && (
        <div className="grid md:grid-cols-2 gap-6">
          <form
            onSubmit={handleAddSheet}
            className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3"
          >
            <h2 className="font-display text-base font-bold">Add Official DSA Sheet</h2>
            <input
              type="text"
              required
              value={sheetTitle}
              onChange={(e) => setSheetTitle(e.target.value)}
              placeholder="Sheet Title"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <input
              type="text"
              required
              value={sheetDesc}
              onChange={(e) => setSheetDesc(e.target.value)}
              placeholder="Sheet Description"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <input
              type="number"
              min={1}
              value={sheetHours}
              onChange={(e) => setSheetHours(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#635BFF] text-white text-xs font-semibold">
              Create Sheet
            </button>
          </form>

          <form
            onSubmit={handleAddTopic}
            className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3"
          >
            <h2 className="font-display text-base font-bold">Add Topic to Sheet</h2>
            <select
              value={topicSheetId}
              onChange={(e) => setTopicSheetId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            >
              {sheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="New Topic Title"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#635BFF] text-white text-xs font-semibold">
              Add Topic
            </button>
          </form>
        </div>
      )}

      {tab === 'roadmaps' && (
        <div className="grid md:grid-cols-2 gap-6 items-start">
          <form
            onSubmit={handleAddRoadmap}
            className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3"
          >
            <h2 className="font-display text-base font-bold">Create Roadmap</h2>
            <input
              type="text"
              required
              value={rmTitle}
              onChange={(e) => setRmTitle(e.target.value)}
              placeholder="Roadmap Title"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={rmCategory}
                onChange={(e) =>
                  setRmCategory(
                    e.target.value as 'DSA' | 'Language' | 'Development' | 'Specialized' | 'Interview'
                  )
                }
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
              >
                <option value="DSA">DSA</option>
                <option value="Language">Language</option>
                <option value="Development">Development</option>
                <option value="Specialized">Specialized</option>
                <option value="Interview">Interview</option>
              </select>
              <input
                type="number"
                min={1}
                value={rmWeeks}
                onChange={(e) => setRmWeeks(Number(e.target.value))}
                placeholder="Weeks"
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
              />
            </div>
            <input
              type="text"
              required
              value={rmDesc}
              onChange={(e) => setRmDesc(e.target.value)}
              placeholder="Roadmap summary"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <input
              type="text"
              required
              value={rmModuleTitle}
              onChange={(e) => setRmModuleTitle(e.target.value)}
              placeholder="First Module Title"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <input
              type="text"
              required
              value={rmModuleSummary}
              onChange={(e) => setRmModuleSummary(e.target.value)}
              placeholder="First Module Description"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#635BFF] text-white text-xs font-semibold">
              Publish Roadmap
            </button>
          </form>

          <div className="rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
            {roadmaps.map((rm) => (
              <div key={rm.id} className="px-4 py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold">{rm.title}</div>
                  <div className="text-[#64748B]">
                    {rm.category} · {rm.modules.length} modules
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/roadmaps/${rm.id}`, { method: 'DELETE' });
                    await refreshAll();
                    showToast('Roadmap removed.', 'info');
                  }}
                  className="p-1.5 text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && analytics && (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center gap-2 text-xs font-semibold">
            <Users className="w-4 h-4 text-[#635BFF]" />
            <span>Registered Accounts ({analytics.users.length})</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-[#64748B]">
                  <th className="py-2.5 px-4">User</th>
                  <th className="py-2.5 px-4">College</th>
                  <th className="py-2.5 px-4">Solved</th>
                  <th className="py-2.5 px-4">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {analytics.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold">{u.name}</div>
                      <div className="text-[#64748B]">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 text-[#64748B]">{u.college || '—'}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{u.solvedCount}</td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          void handleToggleRole(u.id, e.target.value as 'student' | 'admin')
                        }
                        className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19]"
                      >
                        <option value="student">Student</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
