import crypto from 'crypto';
import express, { type Router } from 'express';
import { z } from 'zod';
import {
  attachOptionalAuth,
  type AuthenticatedRequest,
  clearSessionCookie,
  createSession,
  extractTokenFromRequest,
  hashSecret,
  requireAdmin,
  requireAuth,
  verifySecret,
} from './auth.ts';
import { getStore, isSafeAssetOrHttpsUrl, sanitizeUser, saveStore } from './store.ts';
import type {
  Achievement,
  DashboardStats,
  DSASheet,
  Problem,
  ProgrammingLanguage,
  Roadmap,
  Topic,
  UserActivity,
  UserProfile,
} from '../src/types/launchpad.ts';

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayDateStr(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function recordUserActivity(
  userId: string,
  action: { type: 'solved' | 'attempted' | 'roadmap' | 'placement'; label: string }
): void {
  const store = getStore();
  const today = todayDateStr();
  let activity: UserActivity | undefined = store.activities.find(
    (a) => a.userId === userId && a.date === today
  );
  if (!activity) {
    activity = {
      id: `act-${userId}-${today}`,
      userId,
      date: today,
      count: 0,
      actions: [],
    };
    store.activities.push(activity);
  }
  activity.count += 1;
  activity.actions.unshift({
    type: action.type,
    label: action.label,
    timestamp: new Date().toISOString(),
  });
  if (activity.actions.length > 30) {
    activity.actions = activity.actions.slice(0, 30);
  }

  const profile = store.profiles.find((p) => p.userId === userId);
  if (profile) {
    if (profile.lastActiveDate === today) {
      // Streak already counted today
    } else if (profile.lastActiveDate === yesterdayDateStr(today)) {
      profile.currentStreak += 1;
      profile.lastActiveDate = today;
    } else {
      profile.currentStreak = 1;
      profile.lastActiveDate = today;
    }
    if (profile.currentStreak > profile.longestStreak) {
      profile.longestStreak = profile.currentStreak;
    }
  }
}

function evaluateAchievements(userId: string): void {
  const store = getStore();
  const existingCodes = new Set(
    store.achievements.filter((a) => a.userId === userId).map((a) => a.code)
  );
  const solvedProgress = store.problemProgress.filter((p) => p.userId === userId && p.solved);
  const solvedIds = new Set(solvedProgress.map((p) => p.problemId));
  const solvedProblems = store.problems.filter((p) => solvedIds.has(p.id));
  const profile = store.profiles.find((p) => p.userId === userId);
  const roadmapCount = store.roadmapProgress
    .filter((r) => r.userId === userId)
    .reduce((acc, r) => acc + r.completedModuleIds.length, 0);

  const unlock = (code: string, title: string, description: string) => {
    if (existingCodes.has(code)) return;
    const item: Achievement = {
      id: `ach-${crypto.randomUUID()}`,
      userId,
      code,
      title,
      description,
      unlockedAt: new Date().toISOString(),
    };
    store.achievements.push(item);
    existingCodes.add(code);
  };

  if (solvedProblems.length >= 1) {
    unlock('FIRST_SOLVE', 'First Milestone', 'Solved your first coding problem on Launchpad.');
  }
  if (solvedProblems.length >= 5) {
    unlock('FIVE_SOLVED', 'Consistent Builder', 'Solved 5 DSA problems across curated sheets.');
  }
  if (solvedProblems.length >= 10) {
    unlock('TEN_SOLVED', 'Interview Contender', 'Solved 10 DSA problems with tracked progress.');
  }
  if (solvedProblems.some((p) => p.difficulty === 'Hard')) {
    unlock('HARD_SLAYER', 'Hard Problem Slayer', 'Solved a Hard-tier algorithmic challenge.');
  }
  if (profile && profile.currentStreak >= 3) {
    unlock('STREAK_3', '3-Day Momentum', 'Maintained a 3-day consecutive practice streak.');
  }
  if (profile && profile.currentStreak >= 7) {
    unlock('STREAK_7', 'Weekly Iron Streak', 'Maintained a 7-day consecutive practice streak.');
  }
  if (roadmapCount >= 1) {
    unlock('ROADMAP_EXPLORER', 'Pathfinder', 'Completed your first structured roadmap module.');
  }
}

function buildAuthPayload(userId: string) {
  const store = getStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return null;
  let profile = store.profiles.find((p) => p.userId === userId);
  if (!profile) {
    profile = {
      userId,
      avatarUrl: '/src/assets/images/avatar_engineer_ananya_1796432654687.jpg',
      college: '',
      graduationYear: new Date().getFullYear() + 1,
      preferredLanguage: 'cpp',
      learningGoals: 'Crack SDE-1 product engineering interviews',
      targetCompanies: ['Google', 'Amazon', 'Microsoft'],
      dailyGoal: 2,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
    };
    store.profiles.push(profile);
    saveStore(store);
  }
  const achievements = store.achievements.filter((a) => a.userId === userId);
  const completedPlacementTopics = store.placementCompletions[userId] || [];
  return {
    user: sanitizeUser(user),
    profile,
    achievements,
    completedPlacementTopics,
  };
}

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128),
  college: z.string().trim().max(120).optional(),
  graduationYear: z.number().int().min(2000).max(2035).optional(),
  preferredLanguage: z.enum(['javascript', 'python', 'cpp', 'java']).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(120),
  recoveryKey: z.string().trim().min(6).max(64),
  newPassword: z.string().min(6).max(128),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(6).max(128),
});

const problemProgressSchema = z.object({
  problemId: z.string().min(1).max(120),
  solved: z.boolean().optional(),
  incrementAttempt: z.boolean().optional(),
  language: z.enum(['javascript', 'python', 'cpp', 'java']).optional(),
  code: z.string().max(30000).optional(),
});

const customSheetCreateSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  problemIds: z.array(z.string().max(120)).max(200).optional(),
});

const customSheetPatchSchema = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional(),
  addProblemId: z.string().max(120).optional(),
  removeProblemId: z.string().max(120).optional(),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  avatarUrl: z.string().trim().max(300).optional(),
  college: z.string().trim().max(120).optional(),
  graduationYear: z.number().int().min(2000).max(2035).optional(),
  preferredLanguage: z.enum(['javascript', 'python', 'cpp', 'java']).optional(),
  learningGoals: z.string().trim().max(300).optional(),
  targetCompanies: z.array(z.string().trim().max(40)).max(15).optional(),
  dailyGoal: z.number().int().min(1).max(20).optional(),
});

const executeSchema = z.object({
  language: z.enum(['javascript', 'python', 'cpp', 'java']),
  sourceCode: z.string().min(1).max(40000),
  stdin: z.string().max(10000).optional(),
});

const adminProblemSchema = z.object({
  title: z.string().trim().min(2).max(120),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  platform: z.enum(['LeetCode', 'GeeksforGeeks', 'CodeStudio', 'Launchpad']),
  topicTags: z.array(z.string().trim().max(40)).min(1).max(10),
  companies: z.array(z.string().trim().max(40)).max(15),
  statement: z.string().trim().min(10).max(6000),
  constraints: z.array(z.string().trim().max(200)).max(15).optional(),
  hints: z.array(z.string().trim().max(400)).max(10).optional(),
  problemUrl: z.string().trim().max(300).optional(),
  videoUrl: z.string().trim().max(300).optional(),
  editorialUrl: z.string().trim().max(300).optional(),
  editorialMarkdown: z.string().trim().max(4000).optional(),
  timeComplexity: z.string().trim().max(60).optional(),
  spaceComplexity: z.string().trim().max(60).optional(),
  sheetId: z.string().max(120).optional(),
  topicId: z.string().max(120).optional(),
});

export function createApiRouter(): Router {
  const router = express.Router();
  router.use(attachOptionalAuth);

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // --- AUTH ---
  router.post('/auth/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
      return;
    }

    const store = getStore();
    const emailLower = parsed.data.email.toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const recoveryKey = `LP-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const newUser = {
      id: userId,
      email: emailLower,
      name: parsed.data.name,
      role: 'student' as const,
      createdAt: new Date().toISOString(),
      passwordHash: hashSecret(parsed.data.password),
      recoveryKeyHash: hashSecret(recoveryKey),
    };

    const newProfile: UserProfile = {
      userId,
      avatarUrl: '/src/assets/images/avatar_engineer_ananya_1796432654687.jpg',
      college: parsed.data.college || '',
      graduationYear: parsed.data.graduationYear || new Date().getFullYear() + 1,
      preferredLanguage: parsed.data.preferredLanguage || 'cpp',
      learningGoals: 'Build daily problem-solving consistency for software engineering placements.',
      targetCompanies: ['Google', 'Amazon', 'Microsoft'],
      dailyGoal: 2,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
    };

    store.users.push(newUser);
    store.profiles.push(newProfile);
    saveStore(store);

    const token = createSession(userId, res);
    res.status(201).json({
      token,
      recoveryKey,
      session: buildAuthPayload(userId),
    });
  });

  router.post('/auth/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }
    const store = getStore();
    const user = store.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
    if (!user || !verifySecret(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = createSession(user.id, res);
    res.json({
      token,
      session: buildAuthPayload(user.id),
    });
  });

  router.post('/auth/logout', (req, res) => {
    const { token } = extractTokenFromRequest(req);
    clearSessionCookie(res, token || undefined);
    res.json({ ok: true });
  });

  router.get('/auth/me', (req: AuthenticatedRequest, res) => {
    if (!req.authUser) {
      res.json({ session: null });
      return;
    }
    res.json({ session: buildAuthPayload(req.authUser.id) });
  });

  router.post('/auth/forgot-password', (req, res) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password reset fields.' });
      return;
    }
    const store = getStore();
    const user = store.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
    if (!user || !verifySecret(parsed.data.recoveryKey, user.recoveryKeyHash)) {
      res.status(400).json({ error: 'Email or recovery key did not match our records.' });
      return;
    }
    user.passwordHash = hashSecret(parsed.data.newPassword);
    // Rotate recovery key on use
    const nextRecoveryKey = `LP-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;
    user.recoveryKeyHash = hashSecret(nextRecoveryKey);
    saveStore(store);
    res.json({ ok: true, newRecoveryKey: nextRecoveryKey });
  });

  router.post('/auth/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    const store = getStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user || !verifySecret(parsed.data.currentPassword, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    user.passwordHash = hashSecret(parsed.data.newPassword);
    saveStore(store);
    res.json({ ok: true });
  });

  router.get('/auth/admin-status', (_req, res) => {
    const store = getStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const hasAdmin = store.users.some((u) => u.role === 'admin') || Boolean(store.adminPasscodeHash);
    res.json({
      hasAdmin,
      envConfigured: envPasscode.length > 0,
    });
  });

  router.post('/auth/claim-admin', requireAuth, (req: AuthenticatedRequest, res) => {
    const schema = z.object({ passcode: z.string().min(4).max(128) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Passcode must be at least 4 characters.' });
      return;
    }

    const store = getStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      const a = Buffer.from(parsed.data.passcode);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(403).json({ error: 'Invalid admin passcode.' });
        return;
      }
      user.role = 'admin';
      saveStore(store);
      res.json({ session: buildAuthPayload(user.id) });
      return;
    }

    if (!store.adminPasscodeHash) {
      store.adminPasscodeHash = hashSecret(parsed.data.passcode);
      user.role = 'admin';
      saveStore(store);
      res.json({ session: buildAuthPayload(user.id) });
      return;
    }

    if (!verifySecret(parsed.data.passcode, store.adminPasscodeHash)) {
      res.status(403).json({ error: 'Invalid admin passcode.' });
      return;
    }

    user.role = 'admin';
    saveStore(store);
    res.json({ session: buildAuthPayload(user.id) });
  });

  // --- CATALOG & PROBLEMS ---
  router.get('/catalog', (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const userId = req.authUser?.id;

    const visibleSheets = store.sheets.filter(
      (s) => s.category === 'Official' || (userId && s.ownerId === userId)
    );
    const visibleSheetIds = new Set(visibleSheets.map((s) => s.id));
    const visibleTopics = store.topics.filter((t) => visibleSheetIds.has(t.sheetId));

    const userProgress: Record<string, (typeof store.problemProgress)[number]> = {};
    const userBookmarks: string[] = [];
    const userNotes: Record<string, (typeof store.notes)[number]> = {};
    const userRoadmapProgress: Record<string, string[]> = {};

    if (userId) {
      for (const p of store.problemProgress) {
        if (p.userId === userId) userProgress[p.problemId] = p;
      }
      for (const b of store.bookmarks) {
        if (b.userId === userId) userBookmarks.push(b.problemId);
      }
      for (const n of store.notes) {
        if (n.userId === userId) userNotes[n.problemId] = n;
      }
      for (const r of store.roadmapProgress) {
        if (r.userId === userId) userRoadmapProgress[r.roadmapId] = r.completedModuleIds;
      }
    }

    res.json({
      sheets: visibleSheets,
      topics: visibleTopics,
      problems: store.problems,
      roadmaps: store.roadmaps,
      dailyChallenge: store.dailyChallenge,
      userProgress,
      userBookmarks,
      userNotes,
      userRoadmapProgress,
    });
  });

  router.get('/problems/:slug', (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const problem = store.problems.find((p) => p.slug === req.params.slug || p.id === req.params.slug);
    if (!problem) {
      res.status(404).json({ error: 'Problem not found.' });
      return;
    }
    const userId = req.authUser?.id;
    const progress = userId
      ? store.problemProgress.find((p) => p.userId === userId && p.problemId === problem.id) || null
      : null;
    const bookmarked = userId
      ? store.bookmarks.some((b) => b.userId === userId && b.problemId === problem.id)
      : false;
    const note = userId
      ? store.notes.find((n) => n.userId === userId && n.problemId === problem.id) || null
      : null;
    const related = store.problems.filter((p) => problem.relatedProblemSlugs.includes(p.slug));

    res.json({ problem, progress, bookmarked, note, related });
  });

  // --- STUDENT DASHBOARD ---
  router.get('/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const userId = req.authUser!.id;
    const profile = store.profiles.find((p) => p.userId === userId);
    const totalProblems = store.problems.length;
    const userSolvedSet = new Set(
      store.problemProgress.filter((p) => p.userId === userId && p.solved).map((p) => p.problemId)
    );

    const diffBreakdown = {
      Easy: { solved: 0, total: 0 },
      Medium: { solved: 0, total: 0 },
      Hard: { solved: 0, total: 0 },
    };

    const topicTotals = new Map<string, { solved: number; total: number }>();
    for (const prob of store.problems) {
      const isSolved = userSolvedSet.has(prob.id);
      diffBreakdown[prob.difficulty].total += 1;
      if (isSolved) diffBreakdown[prob.difficulty].solved += 1;

      const primaryTopic = prob.topicTags[0] || 'General';
      const cur = topicTotals.get(primaryTopic) || { solved: 0, total: 0 };
      cur.total += 1;
      if (isSolved) cur.solved += 1;
      topicTotals.set(primaryTopic, cur);
    }

    const topicCompletion = Array.from(topicTotals.entries())
      .map(([topic, counts]) => ({
        topic,
        solved: counts.solved,
        total: counts.total,
        percentage: counts.total > 0 ? Math.round((counts.solved / counts.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    const userActivityByDate = new Map<string, number>();
    const recentActivity: Array<{ type: string; label: string; timestamp: string }> = [];
    for (const act of store.activities) {
      if (act.userId === userId) {
        userActivityByDate.set(act.date, act.count);
        for (const item of act.actions) {
          recentActivity.push(item);
        }
      }
    }
    recentActivity.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    // Build 140-day (20-week) heatmap + 7-day weekly chart
    const heatmap: Array<{ date: string; count: number }> = [];
    const now = new Date();
    for (let i = 139; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      heatmap.push({ date: dateStr, count: userActivityByDate.get(dateStr) || 0 });
    }

    const weeklyChart: Array<{ day: string; date: string; solved: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
      weeklyChart.push({
        day: dayLabel,
        date: dateStr,
        solved: userActivityByDate.get(dateStr) || 0,
      });
    }

    const userRoadmaps = store.roadmapProgress.filter((r) => r.userId === userId);
    let continueRoadmap: DashboardStats['continueRoadmap'] = null;
    if (userRoadmaps.length > 0) {
      const latest = [...userRoadmaps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
      const rm = store.roadmaps.find((r) => r.id === latest.roadmapId);
      if (rm) {
        continueRoadmap = {
          roadmap: rm,
          completedCount: latest.completedModuleIds.length,
          totalCount: rm.modules.length,
        };
      }
    } else if (store.roadmaps[0]) {
      continueRoadmap = {
        roadmap: store.roadmaps[0],
        completedCount: 0,
        totalCount: store.roadmaps[0].modules.length,
      };
    }

    const recentProgIds = [...store.problemProgress]
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 4)
      .map((p) => p.problemId);
    const recentProblems = recentProgIds
      .map((id) => store.problems.find((p) => p.id === id))
      .filter((p): p is Problem => Boolean(p));

    const dailyChallengeProblem =
      store.problems.find((p) => p.id === store.dailyChallenge.problemId) || store.problems[0] || null;

    const stats: DashboardStats = {
      totalProblems,
      solvedCount: userSolvedSet.size,
      completionPercentage: totalProblems > 0 ? Math.round((userSolvedSet.size / totalProblems) * 100) : 0,
      difficultyBreakdown: diffBreakdown,
      currentStreak: profile?.currentStreak || 0,
      longestStreak: profile?.longestStreak || 0,
      heatmap,
      weeklyChart,
      topicCompletion,
      recentActivity: recentActivity.slice(0, 8),
      continueRoadmap,
      recentProblems,
      dailyChallengeProblem,
      achievements: store.achievements.filter((a) => a.userId === userId),
    };

    res.json(stats);
  });

  // --- USER ACTIONS ---
  router.post('/progress/problem', requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = problemProgressSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid progress payload.' });
      return;
    }

    const store = getStore();
    const userId = req.authUser!.id;
    const problem = store.problems.find((p) => p.id === parsed.data.problemId);
    if (!problem) {
      res.status(404).json({ error: 'Problem not found.' });
      return;
    }

    let entry = store.problemProgress.find(
      (p) => p.userId === userId && p.problemId === problem.id
    );
    const nowIso = new Date().toISOString();

    if (!entry) {
      entry = {
        userId,
        problemId: problem.id,
        solved: false,
        attempts: 0,
        lastLanguage: (parsed.data.language || 'cpp') as ProgrammingLanguage,
        solvedAt: null,
        updatedAt: nowIso,
      };
      store.problemProgress.push(entry);
    }

    const wasSolved = entry.solved;
    if (typeof parsed.data.solved === 'boolean') {
      entry.solved = parsed.data.solved;
      entry.solvedAt = parsed.data.solved ? nowIso : null;
    }
    if (parsed.data.incrementAttempt) {
      entry.attempts += 1;
    }
    if (parsed.data.language) {
      entry.lastLanguage = parsed.data.language;
    }
    if (typeof parsed.data.code === 'string') {
      entry.lastCode = parsed.data.code;
    }
    entry.updatedAt = nowIso;

    if (!wasSolved && entry.solved) {
      recordUserActivity(userId, { type: 'solved', label: `Solved ${problem.title}` });
    } else if (parsed.data.incrementAttempt) {
      recordUserActivity(userId, { type: 'attempted', label: `Ran code on ${problem.title}` });
    }

    evaluateAchievements(userId);
    saveStore(store);

    res.json({
      progress: entry,
      session: buildAuthPayload(userId),
    });
  });

  router.post('/bookmarks/toggle', requireAuth, (req: AuthenticatedRequest, res) => {
    const schema = z.object({ problemId: z.string().min(1).max(120) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid problem ID.' });
      return;
    }

    const store = getStore();
    const userId = req.authUser!.id;
    const idx = store.bookmarks.findIndex(
      (b) => b.userId === userId && b.problemId === parsed.data.problemId
    );
    let bookmarked = false;
    if (idx >= 0) {
      store.bookmarks.splice(idx, 1);
      bookmarked = false;
    } else {
      store.bookmarks.push({
        userId,
        problemId: parsed.data.problemId,
        createdAt: new Date().toISOString(),
      });
      bookmarked = true;
    }
    saveStore(store);
    res.json({ bookmarked });
  });

  router.put('/notes/:problemId', requireAuth, (req: AuthenticatedRequest, res) => {
    const schema = z.object({ content: z.string().max(10000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Note exceeds maximum length.' });
      return;
    }

    const store = getStore();
    const userId = req.authUser!.id;
    const problemId = req.params.problemId;
    let note = store.notes.find((n) => n.userId === userId && n.problemId === problemId);
    const nowIso = new Date().toISOString();
    if (!note) {
      note = { userId, problemId, content: parsed.data.content, updatedAt: nowIso };
      store.notes.push(note);
    } else {
      note.content = parsed.data.content;
      note.updatedAt = nowIso;
    }
    saveStore(store);
    res.json({ note });
  });

  router.post('/progress/roadmap', requireAuth, (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      roadmapId: z.string().min(1).max(120),
      moduleId: z.string().min(1).max(120),
      completed: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid roadmap progress payload.' });
      return;
    }

    const store = getStore();
    const userId = req.authUser!.id;
    const roadmap = store.roadmaps.find((r) => r.id === parsed.data.roadmapId);
    if (!roadmap) {
      res.status(404).json({ error: 'Roadmap not found.' });
      return;
    }

    let entry = store.roadmapProgress.find(
      (r) => r.userId === userId && r.roadmapId === roadmap.id
    );
    if (!entry) {
      entry = {
        userId,
        roadmapId: roadmap.id,
        completedModuleIds: [],
        updatedAt: new Date().toISOString(),
      };
      store.roadmapProgress.push(entry);
    }

    const set = new Set(entry.completedModuleIds);
    if (parsed.data.completed) {
      set.add(parsed.data.moduleId);
      const mod = roadmap.modules.find((m) => m.id === parsed.data.moduleId);
      recordUserActivity(userId, {
        type: 'roadmap',
        label: `Completed "${mod?.title || 'Module'}" in ${roadmap.title}`,
      });
    } else {
      set.delete(parsed.data.moduleId);
    }
    entry.completedModuleIds = Array.from(set);
    entry.updatedAt = new Date().toISOString();

    evaluateAchievements(userId);
    saveStore(store);
    res.json({ completedModuleIds: entry.completedModuleIds, session: buildAuthPayload(userId) });
  });

  router.post('/progress/placement', requireAuth, (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      topicId: z.string().min(1).max(120),
      completed: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid placement progress payload.' });
      return;
    }
    const store = getStore();
    const userId = req.authUser!.id;
    const cur = new Set(store.placementCompletions[userId] || []);
    if (parsed.data.completed) {
      cur.add(parsed.data.topicId);
      recordUserActivity(userId, { type: 'placement', label: `Reviewed placement prep module` });
    } else {
      cur.delete(parsed.data.topicId);
    }
    store.placementCompletions[userId] = Array.from(cur);
    saveStore(store);
    res.json({ completedPlacementTopics: store.placementCompletions[userId] });
  });

  // --- CUSTOM DSA SHEETS ---
  router.post('/sheets/custom', requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = customSheetCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid sheet payload.' });
      return;
    }
    const store = getStore();
    const userId = req.authUser!.id;
    const sheetId = `sheet-custom-${crypto.randomUUID().slice(0, 8)}`;
    const topicId = `topic-custom-${crypto.randomUUID().slice(0, 8)}`;

    const newSheet: DSASheet = {
      id: sheetId,
      slug: `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${sheetId.slice(-4)}`,
      title: parsed.data.title,
      description: parsed.data.description || 'Personal curated practice list.',
      category: 'Custom',
      ownerId: userId,
      estimatedHours: Math.max(4, (parsed.data.problemIds?.length || 1) * 2),
      featured: false,
      createdAt: new Date().toISOString(),
    };
    const newTopic: Topic = {
      id: topicId,
      sheetId,
      title: 'Curated Problems',
      orderIndex: 1,
    };

    store.sheets.push(newSheet);
    store.topics.push(newTopic);

    const problemIds = parsed.data.problemIds || [];
    problemIds.forEach((pid, idx) => {
      const prob = store.problems.find((p) => p.id === pid);
      if (prob) {
        prob.sheetMappings.push({ sheetId, topicId, orderIndex: idx + 1 });
      }
    });

    saveStore(store);
    res.status(201).json({ sheet: newSheet, topic: newTopic });
  });

  router.patch('/sheets/custom/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = customSheetPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid sheet update payload.' });
      return;
    }
    const store = getStore();
    const sheet = store.sheets.find((s) => s.id === req.params.id);
    if (!sheet || sheet.category !== 'Custom' || sheet.ownerId !== req.authUser!.id) {
      res.status(404).json({ error: 'Custom sheet not found or access denied.' });
      return;
    }

    if (parsed.data.title) sheet.title = parsed.data.title;
    if (typeof parsed.data.description === 'string') sheet.description = parsed.data.description;

    const topic = store.topics.find((t) => t.sheetId === sheet.id);
    if (topic && parsed.data.addProblemId) {
      const prob = store.problems.find((p) => p.id === parsed.data.addProblemId);
      if (prob && !prob.sheetMappings.some((m) => m.sheetId === sheet.id)) {
        prob.sheetMappings.push({
          sheetId: sheet.id,
          topicId: topic.id,
          orderIndex: prob.sheetMappings.length + 1,
        });
      }
    }
    if (parsed.data.removeProblemId) {
      const prob = store.problems.find((p) => p.id === parsed.data.removeProblemId);
      if (prob) {
        prob.sheetMappings = prob.sheetMappings.filter((m) => m.sheetId !== sheet.id);
      }
    }
    saveStore(store);
    res.json({ sheet });
  });

  router.delete('/sheets/custom/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = getStore();
    const sheetIdx = store.sheets.findIndex((s) => s.id === req.params.id);
    if (sheetIdx < 0) {
      res.status(404).json({ error: 'Sheet not found.' });
      return;
    }
    const sheet = store.sheets[sheetIdx];
    if (sheet.category !== 'Custom' || sheet.ownerId !== req.authUser!.id) {
      res.status(403).json({ error: 'Cannot delete this sheet.' });
      return;
    }
    store.sheets.splice(sheetIdx, 1);
    store.topics = store.topics.filter((t) => t.sheetId !== sheet.id);
    for (const prob of store.problems) {
      prob.sheetMappings = prob.sheetMappings.filter((m) => m.sheetId !== sheet.id);
    }
    saveStore(store);
    res.json({ ok: true });
  });

  // --- PROFILE ---
  router.put('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
      return;
    }
    if (parsed.data.avatarUrl && !isSafeAssetOrHttpsUrl(parsed.data.avatarUrl)) {
      res.status(400).json({ error: 'Avatar URL must use https:// or a built-in Launchpad portrait.' });
      return;
    }

    const store = getStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    const profile = store.profiles.find((p) => p.userId === req.authUser!.id);
    if (!user || !profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    if (parsed.data.name) user.name = parsed.data.name;
    if (parsed.data.avatarUrl !== undefined) profile.avatarUrl = parsed.data.avatarUrl;
    if (parsed.data.college !== undefined) profile.college = parsed.data.college;
    if (parsed.data.graduationYear !== undefined) profile.graduationYear = parsed.data.graduationYear;
    if (parsed.data.preferredLanguage !== undefined) profile.preferredLanguage = parsed.data.preferredLanguage;
    if (parsed.data.learningGoals !== undefined) profile.learningGoals = parsed.data.learningGoals;
    if (parsed.data.targetCompanies !== undefined) profile.targetCompanies = parsed.data.targetCompanies;
    if (parsed.data.dailyGoal !== undefined) profile.dailyGoal = parsed.data.dailyGoal;

    saveStore(store);
    res.json({ session: buildAuthPayload(user.id) });
  });

  // --- JUDGE0 CODE EXECUTION PROXY ---
  router.post('/execute', async (req, res) => {
    const parsed = executeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid code execution payload.' });
      return;
    }

    const langMap: Record<ProgrammingLanguage, number> = {
      javascript: 63, // Node.js
      python: 71,     // Python 3
      cpp: 54,        // C++ (GCC 9.2.0)
      java: 62,       // Java (OpenJDK 13.0.1)
    };

    const baseUrl = (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/+$/, '');
    const apiKey = (process.env.JUDGE0_API_KEY || '').trim();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (apiKey) {
      headers['X-RapidAPI-Key'] = apiKey;
      headers['X-Auth-Token'] = apiKey;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 14000);

    try {
      const response = await fetch(`${baseUrl}/submissions?base64_encoded=false&wait=true`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          language_id: langMap[parsed.data.language],
          source_code: parsed.data.sourceCode,
          stdin: parsed.data.stdin || '',
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        res.status(502).json({
          error: `Judge0 sandbox returned HTTP ${response.status}. ${
            text ? text.slice(0, 140) : 'Configure JUDGE0_API_URL or try again shortly.'
          }`,
        });
        return;
      }

      const data = (await response.json()) as {
        stdout?: string | null;
        stderr?: string | null;
        compile_output?: string | null;
        status?: { description?: string };
        time?: string | null;
        memory?: number | null;
      };

      res.json({
        stdout: data.stdout || '',
        stderr: data.stderr || '',
        compileOutput: data.compile_output || '',
        statusDescription: data.status?.description || 'Completed',
        time: data.time ?? null,
        memory: data.memory ?? null,
      });
    } catch (error) {
      clearTimeout(timeoutId);
      const message = error instanceof Error && error.name === 'AbortError'
        ? 'Judge0 execution timed out.'
        : 'Unable to reach Judge0 sandbox service from this network environment.';
      res.status(503).json({ error: message });
    }
  });

  // --- ADMIN PANEL ROUTES (RBAC PROTECTED) ---
  router.get('/admin/analytics', requireAuth, requireAdmin, (_req, res) => {
    const store = getStore();
    const users = store.users.map((u) => {
      const profile = store.profiles.find((p) => p.userId === u.id);
      const solvedCount = store.problemProgress.filter((p) => p.userId === u.id && p.solved).length;
      return {
        ...sanitizeUser(u),
        college: profile?.college || '',
        streak: profile?.currentStreak || 0,
        solvedCount,
      };
    });

    res.json({
      totalUsers: store.users.length,
      totalProblems: store.problems.length,
      totalSheets: store.sheets.length,
      totalRoadmaps: store.roadmaps.length,
      totalSolves: store.problemProgress.filter((p) => p.solved).length,
      users,
    });
  });

  router.post('/admin/sheets', requireAuth, requireAdmin, (req, res) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(100),
      description: z.string().trim().min(4).max(400),
      estimatedHours: z.number().int().min(1).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid sheet details.' });
      return;
    }
    const store = getStore();
    const sheet: DSASheet = {
      id: `sheet-${crypto.randomUUID().slice(0, 8)}`,
      slug: parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: parsed.data.title,
      description: parsed.data.description,
      category: 'Official',
      ownerId: null,
      estimatedHours: parsed.data.estimatedHours,
      featured: true,
      createdAt: new Date().toISOString(),
    };
    store.sheets.push(sheet);
    saveStore(store);
    res.status(201).json({ sheet });
  });

  router.delete('/admin/sheets/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    const idx = store.sheets.findIndex((s) => s.id === req.params.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Sheet not found.' });
      return;
    }
    const [removed] = store.sheets.splice(idx, 1);
    store.topics = store.topics.filter((t) => t.sheetId !== removed.id);
    for (const p of store.problems) {
      p.sheetMappings = p.sheetMappings.filter((m) => m.sheetId !== removed.id);
    }
    saveStore(store);
    res.json({ ok: true });
  });

  router.post('/admin/topics', requireAuth, requireAdmin, (req, res) => {
    const schema = z.object({
      sheetId: z.string().min(1).max(120),
      title: z.string().trim().min(2).max(100),
      description: z.string().trim().max(240).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid topic payload.' });
      return;
    }
    const store = getStore();
    const existingCount = store.topics.filter((t) => t.sheetId === parsed.data.sheetId).length;
    const topic: Topic = {
      id: `topic-${crypto.randomUUID().slice(0, 8)}`,
      sheetId: parsed.data.sheetId,
      title: parsed.data.title,
      description: parsed.data.description,
      orderIndex: existingCount + 1,
    };
    store.topics.push(topic);
    saveStore(store);
    res.status(201).json({ topic });
  });

  router.delete('/admin/topics/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    store.topics = store.topics.filter((t) => t.id !== req.params.id);
    for (const p of store.problems) {
      p.sheetMappings = p.sheetMappings.filter((m) => m.topicId !== req.params.id);
    }
    saveStore(store);
    res.json({ ok: true });
  });

  router.post('/admin/problems', requireAuth, requireAdmin, (req, res) => {
    const parsed = adminProblemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid problem payload.' });
      return;
    }
    const d = parsed.data;
    const id = `prob-${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${id.slice(-4)}`;
    const pUrl = d.problemUrl && isSafeAssetOrHttpsUrl(d.problemUrl) ? d.problemUrl : '';
    const vUrl = d.videoUrl && isSafeAssetOrHttpsUrl(d.videoUrl) ? d.videoUrl : '';
    const eUrl = d.editorialUrl && isSafeAssetOrHttpsUrl(d.editorialUrl) ? d.editorialUrl : '';

    const problem: Problem = {
      id,
      slug,
      title: d.title,
      difficulty: d.difficulty,
      platform: d.platform,
      topicTags: d.topicTags,
      companies: d.companies,
      statement: d.statement,
      examples: [{ input: 'See problem statement', output: 'Expected output' }],
      constraints: d.constraints || ['Standard constraints apply'],
      hints: d.hints || ['Break the problem down into smaller subproblems.'],
      defaultStdin: '',
      starterCode: {
        javascript: `// ${d.title}\nconsole.log("Ready");`,
        python: `# ${d.title}\nprint("Ready")`,
        cpp: `#include <iostream>\nusing namespace std;\nint main() { cout << "Ready" << endl; return 0; }`,
        java: `public class Main { public static void main(String[] args) { System.out.println("Ready"); } }`,
      },
      relatedProblemSlugs: [],
      sheetMappings:
        d.sheetId && d.topicId
          ? [{ sheetId: d.sheetId, topicId: d.topicId, orderIndex: 99 }]
          : [],
      resources: {
        id: `res-${id}`,
        problemId: id,
        problemUrl: pUrl,
        isVerifiedProblemUrl: Boolean(pUrl),
        videoUrl: vUrl,
        isVerifiedVideoUrl: Boolean(vUrl),
        editorialUrl: eUrl,
        isVerifiedEditorialUrl: Boolean(eUrl),
        editorialMarkdown: d.editorialMarkdown || 'Editorial curated by Launchpad maintainers.',
        timeComplexity: d.timeComplexity || 'O(n)',
        spaceComplexity: d.spaceComplexity || 'O(1)',
      },
    };

    const store = getStore();
    store.problems.unshift(problem);
    saveStore(store);
    res.status(201).json({ problem });
  });

  router.put('/admin/problems/:id', requireAuth, requireAdmin, (req, res) => {
    const parsed = adminProblemSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid problem update.' });
      return;
    }
    const store = getStore();
    const problem = store.problems.find((p) => p.id === req.params.id);
    if (!problem) {
      res.status(404).json({ error: 'Problem not found.' });
      return;
    }
    const d = parsed.data;
    if (d.title) problem.title = d.title;
    if (d.difficulty) problem.difficulty = d.difficulty;
    if (d.platform) problem.platform = d.platform;
    if (d.topicTags) problem.topicTags = d.topicTags;
    if (d.companies) problem.companies = d.companies;
    if (d.statement) problem.statement = d.statement;
    if (d.problemUrl !== undefined && isSafeAssetOrHttpsUrl(d.problemUrl)) {
      problem.resources.problemUrl = d.problemUrl;
      problem.resources.isVerifiedProblemUrl = Boolean(d.problemUrl);
    }
    if (d.videoUrl !== undefined && isSafeAssetOrHttpsUrl(d.videoUrl)) {
      problem.resources.videoUrl = d.videoUrl;
      problem.resources.isVerifiedVideoUrl = Boolean(d.videoUrl);
    }
    if (d.editorialUrl !== undefined && isSafeAssetOrHttpsUrl(d.editorialUrl)) {
      problem.resources.editorialUrl = d.editorialUrl;
      problem.resources.isVerifiedEditorialUrl = Boolean(d.editorialUrl);
    }
    if (d.editorialMarkdown !== undefined) problem.resources.editorialMarkdown = d.editorialMarkdown;
    if (d.timeComplexity !== undefined) problem.resources.timeComplexity = d.timeComplexity;
    if (d.spaceComplexity !== undefined) problem.resources.spaceComplexity = d.spaceComplexity;
    saveStore(store);
    res.json({ problem });
  });

  router.delete('/admin/problems/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    store.problems = store.problems.filter((p) => p.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  });

  router.post('/admin/roadmaps', requireAuth, requireAdmin, (req, res) => {
    const schema = z.object({
      title: z.string().trim().min(2).max(100),
      category: z.enum(['DSA', 'Language', 'Development', 'Specialized', 'Interview']),
      description: z.string().trim().min(5).max(400),
      estimatedWeeks: z.number().int().min(1).max(104),
      level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
      moduleTitle: z.string().trim().min(2).max(100),
      moduleSummary: z.string().trim().min(4).max(300),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid roadmap payload.' });
      return;
    }
    const store = getStore();
    const rmId = `rm-${crypto.randomUUID().slice(0, 8)}`;
    const roadmap: Roadmap = {
      id: rmId,
      slug: parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: parsed.data.title,
      category: parsed.data.category,
      description: parsed.data.description,
      estimatedWeeks: parsed.data.estimatedWeeks,
      level: parsed.data.level,
      modules: [
        {
          id: `${rmId}-m1`,
          roadmapId: rmId,
          title: parsed.data.moduleTitle,
          orderIndex: 1,
          summary: parsed.data.moduleSummary,
          topics: ['Core Foundations'],
          prerequisites: ['None'],
          estimatedHours: 10,
          resources: [],
        },
      ],
    };
    store.roadmaps.push(roadmap);
    saveStore(store);
    res.status(201).json({ roadmap });
  });

  router.delete('/admin/roadmaps/:id', requireAuth, requireAdmin, (req, res) => {
    const store = getStore();
    store.roadmaps = store.roadmaps.filter((r) => r.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  });

  router.patch('/admin/users/:id/role', requireAuth, requireAdmin, (req, res) => {
    const schema = z.object({ role: z.enum(['student', 'admin']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }
    const store = getStore();
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    target.role = parsed.data.role;
    saveStore(store);
    res.json({ user: sanitizeUser(target) });
  });

  return router;
}
