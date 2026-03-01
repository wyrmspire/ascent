/**
 * Milestone definitions for AscentControl.
 * Milestones are moments worth acknowledging — streak hits, target reached, triage cleared.
 */

export type MilestoneType = 'streak' | 'target' | 'triage' | 'savings';

export interface Milestone {
    id: string;
    title: string;
    message: string;
    type: MilestoneType;
    /** What value the relevant metric must reach to trigger this milestone */
    threshold: number;
    /** Color theme: 'emerald' for positive/savings, 'indigo' for streaks */
    color: 'emerald' | 'indigo' | 'amber';
}

export const MILESTONES: Milestone[] = [
    // --- Streak milestones ---
    {
        id: 'streak-7',
        title: '1 Week Strong',
        message: "7 days on track. You're building a real habit here — not just luck.",
        type: 'streak',
        threshold: 7,
        color: 'indigo',
    },
    {
        id: 'streak-14',
        title: 'Two Weeks Straight',
        message: "14 days. Most people don't make it this far. You did.",
        type: 'streak',
        threshold: 14,
        color: 'indigo',
    },
    {
        id: 'streak-30',
        title: '30 Days',
        message: "A full month on track. This is officially a habit now.",
        type: 'streak',
        threshold: 30,
        color: 'indigo',
    },
    {
        id: 'streak-60',
        title: '60 Days',
        message: "Two months of consistency. That's the kind of thing that changes your financial life.",
        type: 'streak',
        threshold: 60,
        color: 'indigo',
    },
    {
        id: 'streak-90',
        title: '90 Days',
        message: "Three months strong. You've rewritten the script.",
        type: 'streak',
        threshold: 90,
        color: 'indigo',
    },

    // --- Target reached ---
    {
        id: 'target-reached',
        title: "You Hit Your Goal",
        message: "Your safety net reached your target. That's real — you built that.",
        type: 'target',
        threshold: 1, // threshold = 1 means cushionDays >= stabilityTargetDays
        color: 'emerald',
    },

    // --- Triage cleared ---
    {
        id: 'triage-cleared',
        title: 'All Caught Up',
        message: "You cleared your entire spending queue. Everything is reviewed.",
        type: 'triage',
        threshold: 0, // threshold = 0 means 0 pending transactions
        color: 'emerald',
    },
];

/**
 * Check which milestones should be triggered based on current state.
 * Returns milestone IDs that should be celebrated (not already celebrated).
 */
export function checkMilestones(params: {
    cleanStreakDays: number;
    cushionDays: number;
    stabilityTargetDays: number;
    pendingTransactionsCount: number;
    celebratedMilestones: string[];
}): Milestone[] {
    const {
        cleanStreakDays,
        cushionDays,
        stabilityTargetDays,
        pendingTransactionsCount,
        celebratedMilestones,
    } = params;

    const toTrigger: Milestone[] = [];

    for (const milestone of MILESTONES) {
        if (celebratedMilestones.includes(milestone.id)) continue;

        switch (milestone.type) {
            case 'streak':
                if (cleanStreakDays >= milestone.threshold) {
                    toTrigger.push(milestone);
                }
                break;
            case 'target':
                if (cushionDays >= stabilityTargetDays) {
                    toTrigger.push(milestone);
                }
                break;
            case 'triage':
                if (pendingTransactionsCount === 0) {
                    toTrigger.push(milestone);
                }
                break;
        }
    }

    // Return at most one at a time (highest priority first)
    return toTrigger.slice(0, 1);
}
