export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type Platform = 'LeetCode' | 'GeeksforGeeks' | 'CodeStudio' | 'Launchpad';
export type ProgrammingLanguage = 'javascript' | 'python' | 'cpp' | 'java';
export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface UserProfile {
  userId: string;
  avatarUrl: string;
  college: string;
  graduationYear: number;
  preferredLanguage: ProgrammingLanguage;
  learningGoals: string;
  targetCompanies: string[];
  dailyGoal: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

export interface DSASheet {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: 'Official' | 'Custom';
  ownerId: string | null;
  estimatedHours: number;
  featured: boolean;
  createdAt: string;
}

export interface Topic {
  id: string;
  sheetId: string;
  title: string;
  orderIndex: number;
  description?: string;
}

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface ProblemResource {
  id: string;
  problemId: string;
  problemUrl: string;
  isVerifiedProblemUrl: boolean;
  videoUrl: string;
  isVerifiedVideoUrl: boolean;
  editorialUrl: string;
  isVerifiedEditorialUrl: boolean;
  editorialMarkdown: string;
  timeComplexity: string;
  spaceComplexity: string;
}

export interface Problem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  platform: Platform;
  topicTags: string[];
  companies: string[];
  statement: string;
  examples: ProblemExample[];
  constraints: string[];
  hints: string[];
  starterCode: Record<ProgrammingLanguage, string>;
  defaultStdin: string;
  relatedProblemSlugs: string[];
  sheetMappings: Array<{
    sheetId: string;
    topicId: string;
    orderIndex: number;
  }>;
  resources: ProblemResource;
}

export interface UserProblemProgress {
  userId: string;
  problemId: string;
  solved: boolean;
  attempts: number;
  lastLanguage: ProgrammingLanguage;
  lastCode?: string;
  solvedAt: string | null;
  updatedAt: string;
}

export interface UserBookmark {
  userId: string;
  problemId: string;
  createdAt: string;
}

export interface UserNotes {
  userId: string;
  problemId: string;
  content: string;
  updatedAt: string;
}

export interface RoadmapModule {
  id: string;
  roadmapId: string;
  title: string;
  orderIndex: number;
  summary: string;
  topics: string[];
  prerequisites: string[];
  estimatedHours: number;
  resources: Array<{
    label: string;
    url: string;
    type: 'Docs' | 'Guide' | 'Practice';
  }>;
}

export interface Roadmap {
  id: string;
  slug: string;
  title: string;
  category: 'DSA' | 'Language' | 'Development' | 'Specialized' | 'Interview';
  description: string;
  estimatedWeeks: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  modules: RoadmapModule[];
}

export interface UserRoadmapProgress {
  userId: string;
  roadmapId: string;
  completedModuleIds: string[];
  updatedAt: string;
}

export interface DailyChallenge {
  id: string;
  date: string;
  problemId: string;
  bonusPoints: number;
}

export interface UserActivity {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  count: number;
  actions: Array<{
    type: 'solved' | 'attempted' | 'roadmap' | 'placement';
    label: string;
    timestamp: string;
  }>;
}

export interface Achievement {
  id: string;
  userId: string;
  code: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface AuthSessionUser {
  user: User;
  profile: UserProfile;
  achievements: Achievement[];
  completedPlacementTopics: string[];
}

export interface CatalogPayload {
  sheets: DSASheet[];
  topics: Topic[];
  problems: Problem[];
  roadmaps: Roadmap[];
  dailyChallenge: DailyChallenge;
  userProgress: Record<string, UserProblemProgress>;
  userBookmarks: string[];
  userNotes: Record<string, UserNotes>;
  userRoadmapProgress: Record<string, string[]>;
}

export interface DashboardStats {
  totalProblems: number;
  solvedCount: number;
  completionPercentage: number;
  difficultyBreakdown: {
    Easy: { solved: number; total: number };
    Medium: { solved: number; total: number };
    Hard: { solved: number; total: number };
  };
  currentStreak: number;
  longestStreak: number;
  heatmap: Array<{ date: string; count: number }>;
  weeklyChart: Array<{ day: string; date: string; solved: number }>;
  topicCompletion: Array<{ topic: string; solved: number; total: number; percentage: number }>;
  recentActivity: Array<{ type: string; label: string; timestamp: string }>;
  continueRoadmap: {
    roadmap: Roadmap;
    completedCount: number;
    totalCount: number;
  } | null;
  recentProblems: Problem[];
  dailyChallengeProblem: Problem | null;
  achievements: Achievement[];
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  compileOutput: string;
  statusDescription: string;
  time: string | null;
  memory: number | null;
}
