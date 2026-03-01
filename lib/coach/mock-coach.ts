import { CoachContext } from './context';

// ── Mock Coach (fallback when no API key) ─────────────────────────────────

const TONE_PREFIX: Record<string, string> = {
    'Gentle': '',
    'Direct': '',
    'No BS': 'Real talk. ',
};

const TONE_SUFFIX_COACHING: Record<string, string> = {
    'Gentle': " You're doing better than you think.",
    'Direct': " That's the situation. Here's what to do about it.",
    'No BS': " That's it. Act on it.",
};

interface MockResponse {
    keywords: string[];
    generator: (ctx: CoachContext) => string;
}

const RESPONSE_TEMPLATES: MockResponse[] = [
    {
        keywords: ['spent', 'spending', 'money go', 'where did', 'leak'],
        generator: (ctx) => {
            const top = ctx.overspentCategories[0];
            if (top) {
                return `${TONE_PREFIX[ctx.tone]}Your biggest overspend right now is ${top.name} — you're $${(top.overBy / 100).toFixed(0)} over budget there. That's eating into your safety net.${TONE_SUFFIX_COACHING[ctx.tone]}`;
            }
            const recent = ctx.recentTransactions[0];
            if (recent) {
                return `${TONE_PREFIX[ctx.tone]}Looking at your recent history, ${recent.merchant} was your last purchase ($${Math.abs(recent.amountCents / 100).toFixed(0)}). Overall you're actually tracking pretty well right now.`;
            }
            return `${TONE_PREFIX[ctx.tone]}Hard to say without more data. Try logging a few purchases and I can give you a better read.`;
        },
    },
    {
        keywords: ['safety net', 'cushion', 'days', 'grow', 'reach', '14 days', 'goal'],
        generator: (ctx) => {
            const gap = ctx.stabilityTarget - ctx.cushionDays;
            if (gap <= 0) {
                return `${TONE_PREFIX[ctx.tone]}You're already at your goal — ${ctx.cushionDays.toFixed(1)} days against a ${ctx.stabilityTarget}-day target. Now it's about keeping it there.`;
            }
            const bills = ctx.upcomingBills.map(b => b.name).join(', ');
            const billsNote = bills ? ` After covering ${bills}, focus on not overspending in any category.` : '';
            return `${TONE_PREFIX[ctx.tone]}You're at ${ctx.cushionDays.toFixed(1)} days right now — ${gap.toFixed(1)} short of your ${ctx.stabilityTarget}-day goal.${billsNote} Cut the biggest leaks first.${TONE_SUFFIX_COACHING[ctx.tone]}`;
        },
    },
    {
        keywords: ['car', 'afford', 'buy', 'purchase', 'big', 'expensive'],
        generator: (ctx) => {
            if (ctx.cushionDays < ctx.stabilityTarget) {
                return `${TONE_PREFIX[ctx.tone]}You're at ${ctx.cushionDays.toFixed(1)} days — below your ${ctx.stabilityTarget}-day goal. A big purchase right now would take you further from where you need to be. Check the Reality Check tab before deciding.`;
            }
            return `${TONE_PREFIX[ctx.tone]}You're at ${ctx.cushionDays.toFixed(1)} days, which gives you some room. Run it through the Reality Check tab first — see exactly how many days it would cost before you commit.`;
        },
    },
    {
        keywords: ['bills', 'upcoming', 'coming up', 'due', 'rent', 'payment'],
        generator: (ctx) => {
            if (ctx.upcomingBills.length === 0) {
                return `${TONE_PREFIX[ctx.tone]}Nothing major due in the next two weeks — you've got a clear runway. Good time to build the safety net a bit more.`;
            }
            const next = ctx.upcomingBills[0];
            return `${TONE_PREFIX[ctx.tone]}Your next bill is ${next.name} — $${(next.amountCents / 100).toFixed(0)} in ${next.daysUntilDue} days. ${ctx.upcomingBills.length > 1 ? `Plus ${ctx.upcomingBills.length - 1} more this month.` : ''} Your safety net covers it at ${ctx.cushionDays.toFixed(1)} days.`;
        },
    },
    {
        keywords: ['streak', 'track', 'doing', 'progress', 'good', 'well'],
        generator: (ctx) => {
            if (ctx.cleanStreakDays >= 14) {
                return `${TONE_PREFIX[ctx.tone]}${ctx.cleanStreakDays} days on track — that's real. It doesn't happen by accident. Keep it going.`;
            }
            if (ctx.cleanStreakDays >= 7) {
                return `${TONE_PREFIX[ctx.tone]}${ctx.cleanStreakDays}-day streak. You're building a habit. The first two weeks are the hardest — you're past that hump.`;
            }
            return `${TONE_PREFIX[ctx.tone]}${ctx.cleanStreakDays} days on track so far. Every day counts — keep logging and I'll keep score.`;
        },
    },
    {
        keywords: ['help', 'what should', 'advice', 'do i', 'next step'],
        generator: (ctx) => {
            if (ctx.overspentCategories.length > 0) {
                const cat = ctx.overspentCategories[0];
                return `${TONE_PREFIX[ctx.tone]}Right now, the most important thing is getting ${cat.name} back under control — you're $${(cat.overBy / 100).toFixed(0)} over. Pull back there and your safety net will recover in a few days.`;
            }
            if (ctx.upcomingBills.length > 0) {
                const next = ctx.upcomingBills[0];
                return `${TONE_PREFIX[ctx.tone]}You've got ${next.name} coming up in ${next.daysUntilDue} days ($${(next.amountCents / 100).toFixed(0)}). Biggest move: don't spend outside essentials until that's cleared.`;
            }
            return `${TONE_PREFIX[ctx.tone]}You're in okay shape right now. Best thing you can do is keep logging your spending so we can catch any leaks early.`;
        },
    },
    {
        keywords: ['how am i doing', 'my goal', 'goal progress', 'on track', 'challenge'],
        generator: (ctx) => {
            const goal = ctx.activeGoal;
            const challenge = ctx.todayChallenge;
            const prefix = TONE_PREFIX[ctx.tone];

            if (!goal) {
                return `${prefix}You haven't set a goal yet — head to Settings and pick one. It makes a massive difference to have something specific to work toward.`;
            }

            // Goal type specific feedback
            if (goal.type === 'safety-net-days') {
                const current = ctx.cushionDays;
                const gap = goal.targetValue - current;
                if (gap <= 0) {
                    const challengeNote = challenge?.status === 'completed' ? " And you finished today's challenge too — strong day." : '';
                    return `${prefix}You hit your goal — ${current.toFixed(1)} days vs your ${goal.targetValue}-day target. That's real progress.${challengeNote}`;
                }
                const challengeNote = challenge ? ` Today's challenge: "${challenge.title}" (${challenge.status}).` : '';
                return `${prefix}You're at ${current.toFixed(1)} days — ${gap.toFixed(1)} short of your ${goal.targetValue}-day goal. Keep cutting the leaks and you'll get there.${challengeNote}`;
            }

            if (goal.type === 'spending-cut') {
                const done = ctx.completedChallengesCount;
                const challengeNote = challenge?.status === 'completed' ? " Nice — you completed today's challenge too." : '';
                return `${prefix}You've knocked out ${done} challenge${done !== 1 ? 's' : ''} toward spending less. Each one adds to your safety net.${challengeNote}${TONE_SUFFIX_COACHING[ctx.tone]}`;
            }

            if (goal.type === 'triage-consistency') {
                const streak = ctx.cleanStreakDays;
                const target = goal.targetValue;
                if (streak >= target) {
                    return `${prefix}${streak} days with your review queue clear — you hit your ${target}-day goal. This habit is the foundation everything else is built on.`;
                }
                return `${prefix}${streak} day${streak !== 1 ? 's' : ''} streak so far toward your ${target}-day consistency goal. Keep your queue clear tonight and you're one day closer.`;
            }

            // Generic fallback with counts
            return `${prefix}You've completed ${ctx.completedChallengesCount} challenge${ctx.completedChallengesCount !== 1 ? 's' : ''} toward your goal: "${goal.title}". Keep it up — consistency is the whole game.`;
        },
    },
];

const FALLBACK_RESPONSES: ((ctx: CoachContext) => string)[] = [
    (ctx) => `${TONE_PREFIX[ctx.tone]}Got it. At ${ctx.cushionDays.toFixed(1)} days, you're ${ctx.cushionDays >= ctx.stabilityTarget ? 'at' : 'below'} your goal. What's on your mind specifically?`,
    (ctx) => `${TONE_PREFIX[ctx.tone]}Tell me more. I can look at your spending, upcoming bills, or the safety net — which would be most useful right now?`,
    (ctx) => `${TONE_PREFIX[ctx.tone]}I hear you. Based on your numbers, your safety net is at ${ctx.cushionDays.toFixed(1)} days. What would you like to dig into?`,
];

let fallbackIndex = 0;

export class MockCoach {
    static generateResponse(userMessage: string, ctx: CoachContext): string {
        const lower = userMessage.toLowerCase();

        for (const template of RESPONSE_TEMPLATES) {
            if (template.keywords.some(k => lower.includes(k))) {
                return template.generator(ctx);
            }
        }

        const response = FALLBACK_RESPONSES[fallbackIndex % FALLBACK_RESPONSES.length](ctx);
        fallbackIndex++;
        return response;
    }
}
