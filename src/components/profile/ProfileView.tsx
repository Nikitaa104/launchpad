import React, { useState } from 'react';
import { Award, Bookmark, Flame, Lock, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { AuthSessionUser, ProgrammingLanguage } from '../../types/launchpad.ts';

const PRESET_AVATARS = [
  '/src/assets/images/avatar_engineer_ananya_1796432654687.jpg',
  '/src/assets/images/avatar_engineer_rohan_1796432653536.jpg',
  '/src/assets/images/avatar_engineer_maya_1796432653847.jpg',
];

export function ProfileView() {
  const { session, setSessionDirect, problems, userProgress, userBookmarks, navigate, showToast } =
    useApp();

  const [name, setName] = useState(session?.user.name || '');
  const [avatarUrl, setAvatarUrl] = useState(session?.profile.avatarUrl || PRESET_AVATARS[0]);
  const [college, setCollege] = useState(session?.profile.college || '');
  const [graduationYear, setGraduationYear] = useState<number>(
    session?.profile.graduationYear || 2027
  );
  const [preferredLanguage, setPreferredLanguage] = useState<ProgrammingLanguage>(
    session?.profile.preferredLanguage || 'cpp'
  );
  const [learningGoals, setLearningGoals] = useState(session?.profile.learningGoals || '');
  const [dailyGoal, setDailyGoal] = useState<number>(session?.profile.dailyGoal || 2);
  const [companiesInput, setCompaniesInput] = useState(
    (session?.profile.targetCompanies || []).join(', ')
  );
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  if (!session) return null;

  const solvedProblems = problems.filter((p) => userProgress[p.id]?.solved);
  const bookmarkedProblems = problems.filter((p) => userBookmarks.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const targetCompanies = companiesInput
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 15);
      const res = await apiFetch<{ session: AuthSessionUser }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          avatarUrl,
          college,
          graduationYear,
          preferredLanguage,
          learningGoals,
          dailyGoal,
          targetCompanies,
        }),
      });
      setSessionDirect(res.session);
      showToast('Profile settings saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPwd(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password changed successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to change password.', 'error');
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Profile & Settings</h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
          Manage your student profile, learning targets, achievements, and bookmarked questions.
        </p>
      </div>

      {/* Overview Header Card */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={avatarUrl}
            alt={session.user.name}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-full object-cover border border-[#E2E8F0] dark:border-[#1E293B]"
          />
          <div>
            <h2 className="font-display text-xl font-bold">{session.user.name}</h2>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {session.user.email} · {session.user.role === 'admin' ? 'Administrator' : 'Student'}
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
              {session.profile.college || 'College not set'} · Class of {session.profile.graduationYear}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 tabular-nums">
          <div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Solved</div>
            <div className="font-display text-2xl font-bold">{solvedProblems.length}</div>
          </div>
          <div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Streak</div>
            <div className="font-display text-2xl font-bold inline-flex items-center gap-1">
              <Flame className="w-5 h-5 text-amber-500" />
              <span>{session.profile.currentStreak}d</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">Badges</div>
            <div className="font-display text-2xl font-bold">{session.achievements.length}</div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Edit Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-4"
        >
          <h3 className="font-display text-base font-bold">Customize Profile</h3>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-2">Profile Avatar</label>
            <div className="flex flex-wrap items-center gap-3">
              {PRESET_AVATARS.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setAvatarUrl(url)}
                  className={`rounded-full p-0.5 border-2 transition-colors ${
                    avatarUrl === url ? 'border-[#635BFF]' : 'border-transparent'
                  }`}
                >
                  <img
                    src={url}
                    alt="Avatar preset"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover"
                  />
                </button>
              ))}
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Or https:// avatar URL"
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">College / University</label>
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="e.g. IIIT Bangalore"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Graduation Year</label>
              <input
                type="number"
                min={2000}
                max={2035}
                value={graduationYear}
                onChange={(e) => setGraduationYear(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Preferred Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as ProgrammingLanguage)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
              >
                <option value="cpp">C++</option>
                <option value="java">Java</option>
                <option value="python">Python</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Daily Problem Goal
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Target Companies (comma-separated)
              </label>
              <input
                type="text"
                value={companiesInput}
                onChange={(e) => setCompaniesInput(e.target.value)}
                placeholder="Google, Amazon, Microsoft"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Learning Goals</label>
            <textarea
              rows={3}
              value={learningGoals}
              onChange={(e) => setLearningGoals(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>

        {/* Right Column: Badges, Bookmarks, Password */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-bold">
              <Award className="w-4 h-4 text-[#635BFF]" />
              <span>Achievements & Badges</span>
            </div>
            {session.achievements.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Solve problems and build streaks to unlock achievement badges.
              </p>
            ) : (
              <div className="space-y-2.5">
                {session.achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]"
                  >
                    <div className="text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      {ach.title}
                    </div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      {ach.description}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-bold">
              <Bookmark className="w-4 h-4 text-[#635BFF]" />
              <span>Bookmarked Questions ({bookmarkedProblems.length})</span>
            </div>
            {bookmarkedProblems.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                No bookmarked problems yet. Bookmark questions from DSA Sheets or Practice to save them here.
              </p>
            ) : (
              <div className="space-y-1.5">
                {bookmarkedProblems.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigate('problem', { problemSlug: p.slug })}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0F19] hover:border-[#635BFF] border border-[#E2E8F0] dark:border-[#1E293B] text-xs font-medium"
                  >
                    <span className="truncate">{p.title}</span>
                    <span className="text-[#64748B] shrink-0 ml-2">{p.difficulty}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleChangePassword}
            className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] space-y-3"
          >
            <div className="flex items-center gap-2 font-display text-base font-bold">
              <Lock className="w-4 h-4 text-[#635BFF]" />
              <span>Security</span>
            </div>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-xs"
            />
            <button
              type="submit"
              disabled={changingPwd}
              className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#635BFF] text-xs font-semibold"
            >
              {changingPwd ? 'Updating...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
