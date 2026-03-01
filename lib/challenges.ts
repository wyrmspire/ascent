import { AppState, Challenge } from './types';

/** Returns a stable date key for today (YYYY-MM-DD) */
function todayKey(): string {
    return new Date().toISOString().split('T')[0];
}

/** Returns a stable week key (YYYY-WNN) */
function weekKey(): string {
    const date = new Date();
    const jan1 = new Date(date.getFullYear(), 0, 1);
    const week = Math.ceil(((date.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
    return `${date.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

interface ChallengeTemplate {
    title: string;
    description: string | ((state: AppState) => string);
    condition: (state: AppState) => boolean;
    priority: number; // higher = picked first
}

// ── Daily challenge templates (priority-ordered) ─────────────────────────

const DAILY_TEMPLATES: ChallengeTemplate[] = [
    {
        // Triage queue — highest urgency
        title: (state: AppState) => `Review ${state.transactions.filter(t => t.status === 'needs_review').length} new purchases` as unknown as string,
        description: (s: AppState) => `You've got ${s.transactions.filter(t => t.status === 'needs_review').length} item${s.transactions.filter(t => t.status === 'needs_review').length > 1 ? 's' : ''} waiting in your queue. Get it to zero — it takes under 2 minutes.`,
        condition: (s: AppState) => s.transactions.some(t => t.status === 'needs_review'),
        priority: 10,
    } as unknown as ChallengeTemplate,
    {
        // Bill due very soon
        title: 'Confirm your upcoming bill is covered',
        description: (s: AppState) => {
            const soonBill = s.obligations.filter(o => {
                const days = Math.ceil((new Date(o.nextDueDate).getTime() - Date.now()) / 86400000);
                return days >= 0 && days <= 3;
            })[0];
            if (!soonBill) return 'Check that your next bill is covered by your safety net.';
            const days = Math.ceil((new Date(soonBill.nextDueDate).getTime() - Date.now()) / 86400000);
            return `${soonBill.name} is due ${days === 0 ? 'today' : `in ${days} day${days > 1 ? 's' : ''}`}. Open Bills and make sure it's covered.`;
        },
        condition: (s) => s.obligations.some(o => {
            const days = Math.ceil((new Date(o.nextDueDate).getTime() - Date.now()) / 86400000);
            return days >= 0 && days <= 3;
        }),
        priority: 9,
    },
    {
        // Most overspent category
        title: (state: AppState) => {
            const cat = state.categories.filter(c => c.remainingCents < 0).sort((a, b) => a.remainingCents - b.remainingCents)[0];
            return `No ${cat?.name.toLowerCase() || 'extra'} spending today` as unknown as string;
        },
        description: (s: AppState) => {
            const cat = s.categories.filter(c => c.remainingCents < 0).sort((a, b) => a.remainingCents - b.remainingCents)[0];
            const over = cat ? Math.abs(cat.remainingCents / 100).toFixed(0) : '?';
            return `You're $${over} over on ${cat?.name || 'this category'}. One no-spend day adds real time back to your safety net.`;
        },
        condition: (s: AppState) => s.categories.some(c => c.remainingCents < 0),
        priority: 8,
    } as unknown as ChallengeTemplate,
    {
        // Near-limit (>70%) category
        title: (state: AppState) => {
            const cat = state.categories.find(c => c.spentCents / Math.max(c.budgetedCents, 1) >= 0.7 && c.remainingCents > 0);
            return `Keep ${cat?.name.toLowerCase() || 'spending'} under your limit today` as unknown as string;
        },
        description: (s: AppState) => {
            const cat = s.categories.find(c => c.spentCents / Math.max(c.budgetedCents, 1) >= 0.7 && c.remainingCents > 0);
            const pct = cat ? Math.round((cat.spentCents / cat.budgetedCents) * 100) : 70;
            return `You've used ${pct}% of your ${cat?.name || 'category'} budget. Hold off today and you'll end the month in the green.`;
        },
        condition: (s: AppState) => s.categories.some(c => {
            const pct = c.spentCents / Math.max(c.budgetedCents, 1);
            return pct >= 0.7 && c.remainingCents > 0;
        }),
        priority: 7,
    } as unknown as ChallengeTemplate,
    {
        // Below safety net target
        title: 'Find one thing to not buy today',
        description: (s: AppState) => {
            const gap = (s.phaseState.stabilityTargetDays - s.getCushionSnapshot().cushionDays).toFixed(1);
            return `You're ${gap} days short of your ${s.phaseState.stabilityTargetDays}-day goal. Skipping one impulse today could close that gap faster than you think.`;
        },
        condition: (s: AppState) => s.getCushionSnapshot().cushionDays < s.phaseState.stabilityTargetDays,
        priority: 6,
    },
    {
        // Park an impulse
        title: 'Sleep on it before buying',
        description: "If you feel the urge to buy something unplanned today — open Reality Check first. Run the numbers. Then decide.",
        condition: (s: AppState) => s.coachMemory.parkedItems.length === 0,
        priority: 4,
    },
    {
        // General: log everything
        title: 'Log every purchase today',
        description: "Track every purchase within 5 minutes of making it. Awareness is the whole game.",
        condition: () => true,
        priority: 3,
    },
    {
        // Fallback
        title: 'Ask your coach a question',
        description: "Open the Coach tab and ask something about your finances — even if it feels obvious.",
        condition: () => true,
        priority: 1,
    },
];

// ── Weekly challenge templates ───────────────────────────────────────────

const WEEKLY_TEMPLATES: ChallengeTemplate[] = [
    {
        // Multiple overspent categories
        title: (state: AppState) => {
            const cats = state.categories.filter(c => c.remainingCents < 0).slice(0, 2);
            return `3 no-spend days on ${cats.map(c => c.name.toLowerCase()).join(' & ')}` as unknown as string;
        },
        description: (s: AppState) => {
            const cats = s.categories.filter(c => c.remainingCents < 0).slice(0, 2);
            return `${cats.map(c => c.name).join(' and ')} are both over budget. Three no-spend days across these categories is achievable and will meaningfully add to your safety net.`;
        },
        condition: (s: AppState) => s.categories.filter((c: { remainingCents: number }) => c.remainingCents < 0).length >= 2,
        priority: 10,
    } as unknown as ChallengeTemplate,
    {
        // Review all upcoming bills
        title: 'Review every bill due in the next 7 days',
        description: "Head to Bills and confirm every upcoming payment is covered. Peace of mind is worth 5 minutes.",
        condition: (s) => s.obligations.some(o => {
            const days = Math.ceil((new Date(o.nextDueDate).getTime() - Date.now()) / 86400000);
            return days >= 0 && days <= 7;
        }),
        priority: 8,
    },
    {
        // Safety net goal
        title: 'Add 2 days to your safety net this week',
        description: "Log every purchase, skip one meal out, and you'll likely hit this without even noticing.",
        condition: (s) => s.getCushionSnapshot().cushionDays < s.phaseState.stabilityTargetDays,
        priority: 7,
    },
    {
        // Triage consistency
        title: 'Clear your new spending every day this week',
        description: "No unreviewed items at bedtime — 7 nights in a row. This habit is transformational.",
        condition: () => true,
        priority: 5,
    },
    {
        // Fallback
        title: 'Check in with your coach once this week',
        description: "Ask your coach one question about your current situation and actually try their suggestion.",
        condition: () => true,
        priority: 1,
    },
];

// ── Generator functions ───────────────────────────────────────────────────

function resolveDescription(template: ChallengeTemplate, state: AppState): string {
    if (typeof template.description === 'function') return template.description(state);
    return template.description;
}

function resolveTitle(template: ChallengeTemplate, state: AppState): string {
    if (typeof (template as { title: unknown }).title === 'function') {
        return (template.title as unknown as (s: AppState) => string)(state);
    }
    return template.title as string;
}

/**
 * Generate a daily challenge based on current state.
 * Picks the highest-priority template whose condition is met today.
 */
export function generateDailyChallenge(state: AppState): Omit<Challenge, 'id' | 'createdAt'> {
    const sorted = [...DAILY_TEMPLATES].sort((a, b) => b.priority - a.priority);
    const chosen = sorted.find(t => t.condition(state)) ?? sorted[sorted.length - 1];

    return {
        title: resolveTitle(chosen, state),
        description: resolveDescription(chosen, state),
        status: 'open',
        cadence: 'daily',
        dateKey: todayKey(),
    };
}

/**
 * Generate a weekly challenge based on current state.
 */
export function generateWeeklyChallenge(state: AppState): Omit<Challenge, 'id' | 'createdAt'> {
    const sorted = [...WEEKLY_TEMPLATES].sort((a, b) => b.priority - a.priority);
    const chosen = sorted.find(t => t.condition(state)) ?? sorted[sorted.length - 1];

    return {
        title: resolveTitle(chosen, state),
        description: resolveDescription(chosen, state),
        status: 'open',
        cadence: 'weekly',
        dateKey: weekKey(),
    };
}

/**
 * Returns true if today's daily challenge needs to be (re)generated.
 * Only creates one challenge per day.
 */
export function needsNewDailyChallenge(state: AppState): boolean {
    const existing = state.getTodayChallenge();
    return !existing;
}

/**
 * Returns true if this week's weekly challenge needs to be generated.
 */
export function needsNewWeeklyChallenge(state: AppState): boolean {
    const wk = weekKey();
    return !state.challenges.some(c => c.cadence === 'weekly' && c.dateKey === wk && c.status !== 'expired');
}

/**
 * Call on app mount to refresh challenges and expire stale ones.
 * Safe to call multiple times — idempotent per day/week.
 */
export function ensureChallengesRefreshed(state: AppState): void {
    if (needsNewDailyChallenge(state)) {
        state.setTodayChallenge(generateDailyChallenge(state));
    }
    if (needsNewWeeklyChallenge(state)) {
        state.setTodayChallenge(generateWeeklyChallenge(state));
    }
    state.expireChallenges();
}
