import { AppState } from '../types';

export type NudgeTrigger =
    | 'overspend'
    | 'streak-milestone'
    | 'bill-approaching'
    | 'quiet-day'
    | 'spending-spree'
    | 'goal-reached';

export interface Nudge {
    key: string;          // unique per trigger instance, e.g. 'overspend-Dining Out'
    trigger: NudgeTrigger;
    message: string;
    ctaLabel?: string;   // optional "Let's talk" link label
    ctaPrompt?: string;  // optional pre-loaded prompt for the coach deep-link
}

function todayStr() {
    return new Date().toISOString().split('T')[0];
}

/** Returns true if this nudge was already dismissed today */
function alreadyDismissedToday(state: AppState, key: string): boolean {
    const dismissedAt = state.dismissedNudges[key];
    if (!dismissedAt) return false;
    return dismissedAt.startsWith(todayStr());
}

/**
 * Evaluate all nudge triggers against current app state.
 * Returns at most one nudge (highest-priority) to avoid overwhelming the user.
 */
export function getActiveNudge(state: AppState): Nudge | null {
    const snapshot = state.getCushionSnapshot();
    const today = todayStr();

    // ── 1. Overspend — highest priority ────────────────────────────────────
    const overspentCats = state.categories.filter(c => c.remainingCents < 0);
    if (overspentCats.length > 0) {
        const worst = overspentCats.sort((a, b) => a.remainingCents - b.remainingCents)[0];
        const key = `overspend-${worst.id}`;
        if (!alreadyDismissedToday(state, key)) {
            const overBy = Math.abs(worst.remainingCents / 100).toFixed(0);
            return {
                key,
                trigger: 'overspend',
                message: `Heads up — ${worst.name} just went $${overBy} over. Want to talk about it?`,
                ctaLabel: "Let's talk",
                ctaPrompt: `What should I do about overspending in ${worst.name}?`,
            };
        }
    }

    // ── 2. Bill approaching within 2 days ──────────────────────────────────
    const now = Date.now();
    const twoDays = 2 * 86400000;
    const urgentBill = state.obligations.find(o => {
        const due = new Date(o.nextDueDate).getTime();
        return due >= now && due <= now + twoDays;
    });
    if (urgentBill) {
        const key = `bill-${urgentBill.id}`;
        if (!alreadyDismissedToday(state, key)) {
            const daysUntil = Math.ceil((new Date(urgentBill.nextDueDate).getTime() - now) / 86400000);
            const label = daysUntil <= 0 ? 'today' : daysUntil === 1 ? 'tomorrow' : `in ${daysUntil} days`;
            const amount = (urgentBill.amountCents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
            const covered = snapshot.liquidCents >= urgentBill.amountCents;
            return {
                key,
                trigger: 'bill-approaching',
                message: `${urgentBill.name} is due ${label} — ${amount}. ${covered ? "You've got it covered." : "Might be tight — let's check."}`,
                ctaLabel: covered ? undefined : "Let's talk",
            };
        }
    }

    // ── 3. Streak milestone ────────────────────────────────────────────────
    const streak = state.phaseState.cleanStreakDays;
    for (const threshold of [7, 14, 30, 60, 90]) {
        if (streak === threshold) {
            const key = `streak-${threshold}`;
            if (!alreadyDismissedToday(state, key)) {
                return {
                    key,
                    trigger: 'streak-milestone',
                    message: `${threshold} days on track. That's not luck — that's you.`,
                };
            }
        }
    }

    // ── 4. Goal reached ───────────────────────────────────────────────────
    if (snapshot.cushionDays >= state.phaseState.stabilityTargetDays) {
        const key = `goal-reached-${state.phaseState.stabilityTargetDays}`;
        if (!alreadyDismissedToday(state, key)) {
            return {
                key,
                trigger: 'goal-reached',
                message: `You did it — your safety net hit your goal of ${state.phaseState.stabilityTargetDays} days! 🎉`,
                ctaLabel: "What's next?",
                ctaPrompt: `How am I doing on my goal?`,
            };
        }
    }

    // ── 5. Spending spree — 3+ transactions today ─────────────────────────
    const todayTxs = state.transactions.filter(t =>
        t.dateTime.startsWith(today) && t.amountCents < 0 && t.status !== 'needs_review'
    );
    if (todayTxs.length >= 3) {
        const key = `spending-spree-${today}`;
        if (!alreadyDismissedToday(state, key)) {
            return {
                key,
                trigger: 'spending-spree',
                message: `${todayTxs.length} purchases today — want to check how your safety net is doing?`,
                ctaLabel: "Let's talk",
                ctaPrompt: `How is my safety net right now?`,
            };
        }
    }

    // ── 6. Quiet day — no transactions in 2 days (only show if streak > 0) ─
    if (streak > 0 && state.transactions.length > 0) {
        const lastTx = state.transactions[0];
        const hoursSinceLast = (Date.now() - new Date(lastTx.dateTime).getTime()) / 3600000;
        if (hoursSinceLast >= 48) {
            const key = `quiet-day-${today}`;
            if (!alreadyDismissedToday(state, key)) {
                return {
                    key,
                    trigger: 'quiet-day',
                    message: `Been quiet around here. Either great discipline or you forgot about me 😄`,
                    ctaLabel: "Say hi",
                    ctaPrompt: `Hey coach — how am I looking?`,
                };
            }
        }
    }

    return null;
}
