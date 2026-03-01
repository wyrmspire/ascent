import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AppState, CushionSnapshot, Transaction, Goal, Challenge, UserProfile, CycleType } from './types';
import { getScenario } from './scenarios';

const initialScenarioId = 'stabilizing';
const initialScenario = getScenario(initialScenarioId);

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      accounts: initialScenario.accounts,
      transactions: initialScenario.transactions,
      categories: initialScenario.categories,
      obligations: initialScenario.obligations,
      phaseState: initialScenario.phaseState,
      profile: null,
      coachMemory: {
        goal: '14 days stable',
        tone: 'Gentle',
        triggers: [],
        parkedItems: [],
      },

      // Goals & Challenges
      goals: [],
      activeGoalId: null,
      challenges: [],
      completedChallengesCount: 0,
      lastChallengeRefreshDate: null,

      // History
      cushionHistory: [],
      celebratedMilestones: [],
      lastWeeklySummaryDate: null,
      dismissedNudges: {},

      latencyMs: 0,
      featureFlags: {
        debtSnowball: false,
        rewardsMode: false,
        bankLinking: false,
        savedImpactHistory: false,
        rulesEngine: false,
      },
      simulateMorningOpen: false,
      hasCompletedOnboarding: false,
      mockClipboardValue: null,
      budgetCycleView: 'monthly',
      dismissedAlerts: false,
      lastOpenDate: null,
      tutorials: {
        homeCushion: false,
        spendTriage: false,
        impactTimeBleed: false,
        coachIntro: false,
      },

      // ── Computed / Derived ──────────────────────────────────────────────────

      getCushionSnapshot: (): CushionSnapshot => {
        const state = get();

        const liquidCents = state.accounts
          .filter(a => a.liquidFlag)
          .reduce((sum, a) => sum + a.balanceCents, 0);

        const now = Date.now();
        const fourteenDays = 14 * 86400000;
        const upcomingObligationsCents = state.obligations
          .filter(o => {
            const dueTime = new Date(o.nextDueDate).getTime();
            return dueTime >= now && dueTime <= now + fourteenDays;
          })
          .reduce((sum, o) => sum + o.amountCents, 0);

        const netCushionCents = liquidCents - upcomingObligationsCents;

        const coreCategoryBurn = state.categories
          .filter(c => c.isCoreExpense)
          .reduce((sum, c) => sum + c.budgetedCents, 0) / 30;

        const coreObligationBurn = state.obligations
          .filter(o => o.isCore && o.frequency === 'monthly')
          .reduce((sum, o) => sum + o.amountCents, 0) / 30;

        const dailyBurnCents = coreCategoryBurn + coreObligationBurn || 10000;
        const cushionDays = Math.max(0, netCushionCents / dailyBurnCents);

        return { liquidCents, upcomingObligationsCents, netCushionCents, dailyBurnCents, cushionDays };
      },

      getActiveGoal: (): Goal | null => {
        const { goals, activeGoalId } = get();
        if (!activeGoalId) return goals.find(g => g.status === 'active') || null;
        return goals.find(g => g.id === activeGoalId) || null;
      },

      getTodayChallenge: (): Challenge | null => {
        const { challenges } = get();
        const today = new Date().toISOString().split('T')[0];
        return challenges.find(c => c.dateKey === today && c.status !== 'expired') || null;
      },

      getGoalProgressPercent: (): number => {
        const goal = get().getActiveGoal();
        if (!goal || goal.targetValue === 0) return 0;
        return Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100));
      },

      // ── Scenario Actions ───────────────────────────────────────────────────

      loadScenario: (scenarioId: string) => {
        const scenario = getScenario(scenarioId);
        set({
          accounts: scenario.accounts,
          transactions: scenario.transactions,
          categories: scenario.categories,
          obligations: scenario.obligations,
          phaseState: scenario.phaseState,
          dismissedAlerts: false,
        });
      },

      loadCustomScenario: (scenario) => {
        set({
          accounts: scenario.accounts,
          transactions: scenario.transactions,
          categories: scenario.categories,
          obligations: scenario.obligations,
          phaseState: scenario.phaseState,
          dismissedAlerts: false,
        });
      },

      resetScenario: () => {
        get().loadScenario(initialScenarioId);
      },


      // ── Transaction Actions ────────────────────────────────────────────────

      addTransaction: (tx) => {
        const newTx: Transaction = {
          ...tx,
          id: `t_${Date.now()}`,
          source: 'manual',
        };

        set(state => {
          const updatedCategories = state.categories.map(c => {
            if (c.id === tx.categoryId) {
              const newSpent = c.spentCents + Math.abs(tx.amountCents);
              const newRemaining = c.budgetedCents - newSpent;
              return {
                ...c,
                spentCents: newSpent,
                remainingCents: newRemaining,
                colorKey: (newRemaining < 0 ? 'red' : newRemaining < c.budgetedCents * 0.2 ? 'amber' : 'green') as 'red' | 'amber' | 'green'
              };
            }
            return c;
          });

          const updatedAccounts = state.accounts.map(a => {
            if (a.id === tx.accountId) {
              return { ...a, balanceCents: a.balanceCents + tx.amountCents };
            }
            return a;
          });

          const category = updatedCategories.find(c => c.id === tx.categoryId);
          let newPhaseState = { ...state.phaseState };
          if (category && category.remainingCents < 0) {
            newPhaseState.cleanStreakDays = 0;
            newPhaseState.isStabilizing = true;
            newPhaseState.lastRegressionAt = new Date().toISOString();
          }

          return {
            transactions: [newTx, ...state.transactions],
            categories: updatedCategories,
            accounts: updatedAccounts,
            phaseState: newPhaseState,
          };
        });
      },

      updateTransaction: (id, updates) => {
        set(state => ({
          transactions: state.transactions.map(t => t.id === id ? { ...t, ...updates } : t)
        }));
      },

      deleteTransaction: (id) => {
        set(state => ({
          transactions: state.transactions.filter(t => t.id !== id)
        }));
      },

      approveTransaction: (id) => {
        set(state => ({
          transactions: state.transactions.map(t => t.id === id ? { ...t, status: 'cleared' } : t)
        }));
      },

      updateCategoryBudget: (id, newBudgetCents) => {
        set(state => ({
          categories: state.categories.map(c => {
            if (c.id === id) {
              const remaining = newBudgetCents - c.spentCents;
              return {
                ...c,
                budgetedCents: newBudgetCents,
                remainingCents: remaining,
                colorKey: (remaining < 0 ? 'red' : remaining < newBudgetCents * 0.2 ? 'amber' : 'green') as 'red' | 'amber' | 'green'
              };
            }
            return c;
          })
        }));
      },

      setStabilityTarget: (days) => set(state => ({ phaseState: { ...state.phaseState, stabilityTargetDays: days } })),

      completeOnboarding: () => set({ hasCompletedOnboarding: true }),

      setProfile: (profile: UserProfile) => set({ profile }),

      parkItem: (name, amountCents) => set(state => ({
        coachMemory: {
          ...state.coachMemory,
          parkedItems: [...state.coachMemory.parkedItems, { id: `p_${Date.now()}`, name, amountCents, parkedAt: new Date().toISOString() }]
        }
      })),

      removeParkedItem: (id) => set(state => ({
        coachMemory: {
          ...state.coachMemory,
          parkedItems: state.coachMemory.parkedItems.filter(p => p.id !== id)
        }
      })),

      setTone: (tone) => set(state => ({ coachMemory: { ...state.coachMemory, tone } })),

      setLatency: (ms) => set({ latencyMs: ms }),

      toggleMorningOpen: () => set(state => ({ simulateMorningOpen: !state.simulateMorningOpen })),

      acknowledgeMorningFlight: () => set({ simulateMorningOpen: false }),

      setMockClipboardValue: (val) => set({ mockClipboardValue: val }),

      markTutorialSeen: (key) => set(state => ({
        tutorials: { ...state.tutorials, [key]: true }
      })),

      resetTutorials: () => set({
        tutorials: {
          homeCushion: false,
          spendTriage: false,
          impactTimeBleed: false,
          coachIntro: false,
        }
      }),

      setBudgetCycleView: (cycle: CycleType) => set({ budgetCycleView: cycle }),

      dismissAlert: () => set({ dismissedAlerts: true }),

      recordDailySnapshot: () => {
        const today = new Date().toISOString().split('T')[0];
        const snapshot = get().getCushionSnapshot();
        set(state => ({
          cushionHistory: [
            ...state.cushionHistory.filter(h => h.date !== today),
            { date: today, cushionDays: snapshot.cushionDays },
          ].slice(-90), // keep 90 days
          lastOpenDate: today,
        }));
      },

      markBillPaid: (obligationId: string) => {
        set(state => ({
          obligations: state.obligations.map(o => {
            if (o.id === obligationId) {
              // Advance the due date by one month
              const next = new Date(o.nextDueDate);
              next.setMonth(next.getMonth() + 1);
              return { ...o, nextDueDate: next.toISOString(), dueDate: next.toISOString() };
            }
            return o;
          })
        }));
      },

      // ── Goal Actions ───────────────────────────────────────────────────────

      addGoal: (goalData) => {
        const goal: Goal = {
          ...goalData,
          id: `goal_${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        set(state => ({
          goals: [...state.goals, goal],
          activeGoalId: goal.id,
        }));
      },

      setActiveGoal: (id) => set({ activeGoalId: id }),

      updateGoalProgress: (id, value) => {
        set(state => ({
          goals: state.goals.map(g => g.id === id ? { ...g, currentValue: value } : g)
        }));
      },

      // ── Challenge Actions ──────────────────────────────────────────────────

      acceptChallenge: (id) => {
        set(state => ({
          challenges: state.challenges.map(c => c.id === id ? { ...c, status: 'accepted' } : c)
        }));
      },

      completeChallenge: (id) => {
        set(state => ({
          challenges: state.challenges.map(c =>
            c.id === id ? { ...c, status: 'completed', completedAt: new Date().toISOString() } : c
          ),
          completedChallengesCount: state.completedChallengesCount + 1,
        }));
      },

      expireChallenges: () => {
        const today = new Date().toISOString().split('T')[0];
        set(state => ({
          challenges: state.challenges.map(c =>
            c.dateKey < today && c.status === 'open' ? { ...c, status: 'expired' } : c
          )
        }));
      },

      setTodayChallenge: (challengeData) => {
        const challenge: Challenge = {
          ...challengeData,
          id: `ch_${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        set(state => ({
          challenges: [
            ...state.challenges.filter(c => c.dateKey !== challenge.dateKey),
            challenge,
          ]
        }));
      },

      markMilestoneCelebrated: (id: string) => {
        set(state => ({
          celebratedMilestones: [...state.celebratedMilestones, id],
        }));
      },

      setLastWeeklySummaryDate: (date: string) => set({ lastWeeklySummaryDate: date }),

      dismissNudge: (key: string) => set(state => ({
        dismissedNudges: { ...state.dismissedNudges, [key]: new Date().toISOString() },
      })),
    }),
    {
      name: 'ascent-store',
      // Only persist user profile/prefs/onboarding — not mock financial data
      // which resets when scenario changes anyway
      partialize: (state) => ({
        profile: state.profile,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        tutorials: state.tutorials,
        coachMemory: state.coachMemory,
        goals: state.goals,
        activeGoalId: state.activeGoalId,
        challenges: state.challenges,
        lastChallengeRefreshDate: state.lastChallengeRefreshDate,
        completedChallengesCount: state.completedChallengesCount,
        cushionHistory: state.cushionHistory,
        lastWeeklySummaryDate: state.lastWeeklySummaryDate,
        dismissedNudges: state.dismissedNudges,
        featureFlags: state.featureFlags,
        budgetCycleView: state.budgetCycleView,
        latencyMs: state.latencyMs,
        // Critical: these must persist so morning check-in fires once per day
        // and milestones don't repeat after page refresh
        lastOpenDate: state.lastOpenDate,
        celebratedMilestones: state.celebratedMilestones,
        dismissedAlerts: state.dismissedAlerts,
        simulateMorningOpen: state.simulateMorningOpen,
      }),
    }
  )
);
