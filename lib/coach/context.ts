import { AppState, UserProfile, Category, Obligation, Transaction, Goal, Challenge } from '../types';

// ── Context builder ────────────────────────────────────────────────────────

export interface CoachContext {
    cushionDays: number;
    stabilityTarget: number;
    overspentCategories: { name: string; overBy: number }[];
    upcomingBills: { name: string; amountCents: number; daysUntilDue: number }[];
    profile: UserProfile | null;
    recentTransactions: { merchant: string; amountCents: number; categoryName: string; daysAgo: number }[];
    cleanStreakDays: number;
    parkedItems: { name: string; amountCents: number; parkedAt: string }[];
    conversationHistory: { role: 'user' | 'assistant'; content: string }[];
    tone: 'Gentle' | 'Direct' | 'No BS';
    activeGoal: Goal | null;
    todayChallenge: Challenge | null;
    completedChallengesCount: number;
}

export function buildCoachContext(
    state: Pick<AppState, 'getCushionSnapshot' | 'phaseState' | 'categories' | 'obligations' | 'transactions' | 'coachMemory' | 'profile' | 'getActiveGoal' | 'getTodayChallenge' | 'completedChallengesCount'>,
    conversationHistory: { role: 'user' | 'assistant'; content: string }[] = []
): CoachContext {
    const snapshot = state.getCushionSnapshot();
    const now = Date.now();

    const overspentCategories = state.categories
        .filter((c: Category) => c.remainingCents < 0)
        .map((c: Category) => ({
            name: c.name,
            overBy: Math.abs(c.remainingCents),
        }));

    const upcomingBills = state.obligations
        .filter((o: Obligation) => {
            const dueTime = new Date(o.nextDueDate).getTime();
            return dueTime >= now && dueTime <= now + 14 * 86400000;
        })
        .map((o: Obligation) => ({
            name: o.name,
            amountCents: o.amountCents,
            daysUntilDue: Math.ceil((new Date(o.nextDueDate).getTime() - now) / 86400000),
        }))
        .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

    const recentTransactions = state.transactions
        .filter((t: Transaction) => t.status !== 'needs_review')
        .slice(0, 8)
        .map((t: Transaction) => {
            const category = state.categories.find((c: Category) => c.id === t.categoryId);
            const daysAgo = Math.floor((now - new Date(t.dateTime).getTime()) / 86400000);
            return {
                merchant: t.merchantName,
                amountCents: t.amountCents,
                categoryName: category?.name ?? 'Uncategorized',
                daysAgo,
            };
        });

    return {
        cushionDays: snapshot.cushionDays,
        stabilityTarget: state.phaseState.stabilityTargetDays,
        overspentCategories,
        upcomingBills,
        profile: state.profile,
        recentTransactions,
        cleanStreakDays: state.phaseState.cleanStreakDays,
        parkedItems: state.coachMemory.parkedItems,
        conversationHistory: conversationHistory.slice(-10),
        tone: state.coachMemory.tone,
        activeGoal: state.getActiveGoal(),
        todayChallenge: state.getTodayChallenge(),
        completedChallengesCount: state.completedChallengesCount,
    };
}

// ── Context formatter for prompt ──────────────────────────────────────────

export function formatContextForPrompt(ctx: CoachContext): string {
    const lines: string[] = [
        `=== USER FINANCIAL CONTEXT ===`,
        `Safety net: ${ctx.cushionDays.toFixed(1)} days (goal: ${ctx.stabilityTarget} days)`,
        `Clean streak: ${ctx.cleanStreakDays} days`,
        `Tone preference: ${ctx.tone}`,
    ];

    if (ctx.profile) {
        lines.push(`Profile: ${ctx.profile.name} (${ctx.profile.id})`);
    }

    if (ctx.overspentCategories.length > 0) {
        lines.push(`\nOver budget:`);
        ctx.overspentCategories.forEach(c => {
            lines.push(`  - ${c.name}: $${(c.overBy / 100).toFixed(0)} over`);
        });
    }

    if (ctx.upcomingBills.length > 0) {
        lines.push(`\nUpcoming bills (next 14 days):`);
        ctx.upcomingBills.forEach(b => {
            lines.push(`  - ${b.name}: $${(b.amountCents / 100).toFixed(0)} in ${b.daysUntilDue} days`);
        });
    }

    if (ctx.recentTransactions.length > 0) {
        lines.push(`\nRecent transactions:`);
        ctx.recentTransactions.slice(0, 5).forEach(t => {
            const sign = t.amountCents < 0 ? '-' : '+';
            const amount = Math.abs(t.amountCents / 100).toFixed(0);
            lines.push(`  - ${t.merchant}: ${sign}$${amount} (${t.categoryName}, ${t.daysAgo === 0 ? 'today' : `${t.daysAgo}d ago`})`);
        });
    }

    if (ctx.parkedItems.length > 0) {
        lines.push(`\nParked impulses:`);
        ctx.parkedItems.forEach(p => {
            lines.push(`  - ${p.name}: $${(p.amountCents / 100).toFixed(0)}`);
        });
    }

    if (ctx.activeGoal) {
        const pct = ctx.activeGoal.targetValue > 0
            ? Math.min(100, Math.round((ctx.activeGoal.currentValue / ctx.activeGoal.targetValue) * 100))
            : 0;
        lines.push(`\nActive goal: ${ctx.activeGoal.title}`);
        lines.push(`  Progress: ${ctx.activeGoal.currentValue}/${ctx.activeGoal.targetValue} (${pct}%)`);
        lines.push(`  Completed challenges so far: ${ctx.completedChallengesCount}`);
    }

    if (ctx.todayChallenge) {
        lines.push(`\nToday's challenge: ${ctx.todayChallenge.title} (status: ${ctx.todayChallenge.status})`);
    }

    lines.push(`=== END CONTEXT ===`);
    return lines.join('\n');
}
