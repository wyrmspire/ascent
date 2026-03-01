export type AccountType = 'checking' | 'savings' | 'cash' | 'credit';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balanceCents: number;
  liquidFlag: boolean;
  lastUpdatedAt: string;
}

export interface Transaction {
  id: string;
  dateTime: string;
  amountCents: number; // negative spend / positive income
  merchantName: string;
  categoryId: string;
  accountId: string;
  note?: string;
  receiptImageId?: string;
  source: 'mock' | 'manual';
  status: 'pending' | 'cleared' | 'needs_review'; // For triage
}

export type CategoryGroup = 'Essentials' | 'Bills' | 'Lifestyle' | 'Debt' | 'Savings';
export type CycleType = 'monthly' | 'payCycle' | 'rolling30';

export interface Category {
  id: string;
  name: string;
  group: CategoryGroup;
  cycle: CycleType;
  budgetedCents: number;
  spentCents: number; // derived
  remainingCents: number; // derived
  isCoreExpense: boolean; // affects burn / cushion weight
  colorKey: 'green' | 'amber' | 'red' | 'gray';
}

export interface Obligation {
  id: string;
  name: string;
  amountCents: number;
  dueDate: string; // ISO date string
  frequency: 'monthly' | 'weekly' | 'yearly' | 'once';
  isCore: boolean;
  nextDueDate: string; // derived
  category?: string;
}

export interface CushionSnapshot {
  liquidCents: number;
  upcomingObligationsCents: number;
  netCushionCents: number;
  dailyBurnCents: number;
  cushionDays: number;
}

export interface PhaseState {
  currentPhase: 1 | 2 | 3 | 4;
  cleanStreakDays: number;
  allocationComplete: boolean;
  stabilityTargetDays: number; // default 14
  lastRegressionAt?: string;
  isStabilizing: boolean;
}

export interface ImpactInput {
  price: number;
  down: number;
  apr: number;
  term: number;
}

export interface ImpactResult {
  monthlyPayment: number;
  totalInterest: number;
  dailyCost: number;
  cushionBefore: number;
  cushionAfter: number;
  belowTarget: boolean;
  severity: 'low' | 'medium' | 'high';
}

export interface CoachMemory {
  goal: string;
  tone: 'Gentle' | 'Direct' | 'No BS';
  triggers: string[];
  lastCoachSummary?: string;
  parkedItems: { id: string; name: string; amountCents: number; parkedAt: string }[];
}

// ── Profile System ─────────────────────────────────────────────────────────

export type ProfileId =
  | 'survival'
  | 'leaking'
  | 'high-earner'
  | 'stabilizing'
  | 'rebuilt'
  | 'big-purchase'
  | 'new-grad'
  | 'freelancer'
  | 'debt-recovery'
  | 'single-parent';

export interface UserProfile {
  id: ProfileId;
  name: string; // e.g., "Getting Started" for new-grad
  scenarioId: string; // maps to scenarios.ts key
  coachTone: 'Gentle' | 'Direct' | 'No BS';
  coachGreeting: string; // personalized first message
  dashboardEmphasis: 'bills' | 'spending' | 'savings' | 'impact' | 'neutral';
  interviewAnswers: {
    situation: string;
    concern: string;
    tonePreference: string;
  };
}

export interface InterviewState {
  step: number; // 0-2
  answers: Partial<UserProfile['interviewAnswers']>;
}

// ── Goals & Challenges ─────────────────────────────────────────────────────

export type GoalType = 'safety-net-days' | 'spending-cut' | 'triage-consistency' | 'bill-readiness';
export type GoalCadence = 'daily' | 'weekly' | 'monthly';
export type GoalStatus = 'active' | 'completed' | 'paused';
export type ChallengeStatus = 'open' | 'accepted' | 'completed' | 'expired';

export interface Goal {
  id: string;
  type: GoalType;
  title: string;
  description: string;
  cadence: GoalCadence;
  status: GoalStatus;
  targetValue: number; // e.g., 14 for 14-day safety net
  currentValue: number;
  createdAt: string;
  completedAt?: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  status: ChallengeStatus;
  cadence: 'daily' | 'weekly';
  dateKey: string; // YYYY-MM-DD or YYYY-WNN
  createdAt: string;
  completedAt?: string;
}

// ── App State ──────────────────────────────────────────────────────────────

export interface AppState {
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  obligations: Obligation[];
  phaseState: PhaseState;
  coachMemory: CoachMemory;
  profile: UserProfile | null;

  // Goals & Challenges
  goals: Goal[];
  activeGoalId: string | null;
  challenges: Challenge[];
  completedChallengesCount: number;
  lastChallengeRefreshDate: string | null;

  // History
  cushionHistory: Array<{ date: string; cushionDays: number }>;
  celebratedMilestones: string[];
  lastWeeklySummaryDate: string | null;
  dismissedNudges: Record<string, string>; // nudgeKey -> ISO date string when dismissed

  // Settings & Sandbox Flags
  latencyMs: 0 | 250 | 800;
  featureFlags: {
    debtSnowball: boolean;
    rewardsMode: boolean;
    bankLinking: boolean;
    savedImpactHistory: boolean;
    rulesEngine: boolean;
  };
  simulateMorningOpen: boolean;
  hasCompletedOnboarding: boolean;
  mockClipboardValue: number | null;
  budgetCycleView: CycleType;
  dismissedAlerts: boolean;
  lastOpenDate: string | null;
  tutorials: {
    homeCushion: boolean;
    spendTriage: boolean;
    impactTimeBleed: boolean;
    coachIntro: boolean;
  };

  // Derived Data (Computed getters)
  getCushionSnapshot: () => CushionSnapshot;
  getActiveGoal: () => Goal | null;
  getTodayChallenge: () => Challenge | null;
  getGoalProgressPercent: () => number;

  // Actions
  loadScenario: (scenarioId: string) => void;
  loadCustomScenario: (data: import('./scenarios').ScenarioData) => void;
  resetScenario: () => void;
  addTransaction: (tx: Omit<Transaction, 'id' | 'source'>) => void;
  updateTransaction: (id: string, updates: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  approveTransaction: (id: string) => void;
  updateCategoryBudget: (id: string, newBudgetCents: number) => void;
  setStabilityTarget: (days: number) => void;
  completeOnboarding: () => void;
  setProfile: (profile: UserProfile) => void;
  parkItem: (name: string, amountCents: number) => void;
  removeParkedItem: (id: string) => void;
  setTone: (tone: CoachMemory['tone']) => void;
  setLatency: (ms: 0 | 250 | 800) => void;
  toggleMorningOpen: () => void;
  acknowledgeMorningFlight: () => void;
  setMockClipboardValue: (val: number | null) => void;
  markTutorialSeen: (key: keyof AppState['tutorials']) => void;
  resetTutorials: () => void;
  setBudgetCycleView: (cycle: CycleType) => void;
  dismissAlert: () => void;
  recordDailySnapshot: () => void;
  markBillPaid: (obligationId: string) => void;
  // Goal/Challenge actions
  addGoal: (goal: Omit<Goal, 'id' | 'createdAt'>) => void;
  setActiveGoal: (id: string) => void;
  updateGoalProgress: (id: string, value: number) => void;
  acceptChallenge: (id: string) => void;
  completeChallenge: (id: string) => void;
  expireChallenges: () => void;
  setTodayChallenge: (challenge: Omit<Challenge, 'id' | 'createdAt'>) => void;
  markMilestoneCelebrated: (id: string) => void;
  setLastWeeklySummaryDate: (date: string) => void;
  dismissNudge: (key: string) => void;
}
