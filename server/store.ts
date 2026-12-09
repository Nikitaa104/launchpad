import fs from 'fs';
import path from 'path';
import type {
  Achievement,
  DailyChallenge,
  DSASheet,
  Problem,
  Roadmap,
  Topic,
  User,
  UserActivity,
  UserBookmark,
  UserNotes,
  UserProblemProgress,
  UserProfile,
  UserRoadmapProgress,
} from '../src/types/launchpad.ts';
import { SEED_PROBLEMS, SEED_ROADMAPS, SEED_SHEETS, SEED_TOPICS } from '../src/data/seedCatalog.ts';

export interface StoredUser extends User {
  passwordHash: string;
  recoveryKeyHash: string;
}

export interface StoredSession {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

export interface StoreData {
  users: StoredUser[];
  profiles: UserProfile[];
  sessions: StoredSession[];
  adminPasscodeHash: string | null;
  sheets: DSASheet[];
  topics: Topic[];
  problems: Problem[];
  roadmaps: Roadmap[];
  problemProgress: UserProblemProgress[];
  bookmarks: UserBookmark[];
  notes: UserNotes[];
  roadmapProgress: UserRoadmapProgress[];
  dailyChallenge: DailyChallenge;
  activities: UserActivity[];
  achievements: Achievement[];
  placementCompletions: Record<string, string[]>;
}

function resolveStorePath(): { dir: string; file: string } {
  const candidates = [
    path.resolve(process.cwd(), 'data'),
    path.join('/tmp', 'launchpad-data'),
  ];
  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      return { dir, file: path.join(dir, 'launchpad-store.json') };
    } catch {
      // try next candidate
    }
  }
  const fallback = path.join('/tmp', 'launchpad-data');
  return { dir: fallback, file: path.join(fallback, 'launchpad-store.json') };
}

const RESOLVED_STORE = resolveStorePath();
const DATA_DIR = RESOLVED_STORE.dir;
const STORE_PATH = RESOLVED_STORE.file;

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function pickDailyProblem(problems: Problem[], dateStr: string): string {
  if (problems.length === 0) return '';
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return problems[hash % problems.length].id;
}

function createInitialStore(): StoreData {
  const today = todayIsoDate();
  return {
    users: [],
    profiles: [],
    sessions: [],
    adminPasscodeHash: null,
    sheets: structuredClone(SEED_SHEETS),
    topics: structuredClone(SEED_TOPICS),
    problems: structuredClone(SEED_PROBLEMS),
    roadmaps: structuredClone(SEED_ROADMAPS),
    problemProgress: [],
    bookmarks: [],
    notes: [],
    roadmapProgress: [],
    dailyChallenge: {
      id: `dc-${today}`,
      date: today,
      problemId: pickDailyProblem(SEED_PROBLEMS, today),
      bonusPoints: 50,
    },
    activities: [],
    achievements: [],
    placementCompletions: {},
  };
}

let cachedStore: StoreData | null = null;

function ensureDailyChallengeCurrent(store: StoreData): boolean {
  const today = todayIsoDate();
  if (store.dailyChallenge.date !== today || !store.problems.some((p) => p.id === store.dailyChallenge.problemId)) {
    store.dailyChallenge = {
      id: `dc-${today}`,
      date: today,
      problemId: pickDailyProblem(store.problems, today),
      bonusPoints: 50,
    };
    return true;
  }
  return false;
}

export function getStore(): StoreData {
  if (cachedStore) {
    if (ensureDailyChallengeCurrent(cachedStore)) {
      saveStore(cachedStore);
    }
    return cachedStore;
  }

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreData;
      cachedStore = {
        ...createInitialStore(),
        ...parsed,
      };
      if (ensureDailyChallengeCurrent(cachedStore)) {
        saveStore(cachedStore);
      }
      return cachedStore;
    }
  } catch (err) {
    console.error('Failed to read persisted store, initializing fresh store:', err);
  }

  cachedStore = createInitialStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: StoreData): void {
  cachedStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

export function sanitizeUser(user: StoredUser): User {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function isSafeAssetOrHttpsUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/images/') && !url.includes('..')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
