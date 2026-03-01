import { ProfileId, UserProfile } from './types';

// ── Profile definitions ────────────────────────────────────────────────────

const PROFILES: Record<ProfileId, Omit<UserProfile, 'interviewAnswers'>> = {
    'survival': {
        id: 'survival',
        name: 'Making It Day by Day',
        scenarioId: 'tight-margin',
        coachTone: 'Gentle',
        coachGreeting: "I know things are tight right now. Let's focus on getting through this week first — small wins add up, I promise.",
        dashboardEmphasis: 'bills',
    },
    'leaking': {
        id: 'leaking',
        name: 'Good Income, Leaking Out',
        scenarioId: 'high-income',
        coachTone: 'Direct',
        coachGreeting: "You've got the income — let's figure out where it's going. I think you'll be surprised how fixable this is.",
        dashboardEmphasis: 'spending',
    },
    'high-earner': {
        id: 'high-earner',
        name: 'High Income, No Control',
        scenarioId: 'high-income-v2',
        coachTone: 'No BS',
        coachGreeting: "You make good money. Let's talk about why the safety net still feels thin — and what to do about it.",
        dashboardEmphasis: 'impact',
    },
    'stabilizing': {
        id: 'stabilizing',
        name: 'Building Momentum',
        scenarioId: 'stabilizing',
        coachTone: 'Gentle',
        coachGreeting: "You're on a good path — let's keep the momentum going and push that safety net higher.",
        dashboardEmphasis: 'neutral',
    },
    'rebuilt': {
        id: 'rebuilt',
        name: 'In a Good Place',
        scenarioId: 'rebuilt',
        coachTone: 'Direct',
        coachGreeting: "Nice work getting here. Let's talk about what's next — because staying stable and growing are two different games.",
        dashboardEmphasis: 'savings',
    },
    'big-purchase': {
        id: 'big-purchase',
        name: 'Big Decision Ahead',
        scenarioId: 'car-temptation',
        coachTone: 'Direct',
        coachGreeting: "Big purchase on your mind? Let's look at the numbers together before you commit. No pressure — just clarity.",
        dashboardEmphasis: 'impact',
    },
    'new-grad': {
        id: 'new-grad',
        name: 'Just Getting Started',
        scenarioId: 'new-grad',
        coachTone: 'Gentle',
        coachGreeting: "Welcome to the real world of money. Let's build your first safety net together — one small step at a time.",
        dashboardEmphasis: 'spending',
    },
    'freelancer': {
        id: 'freelancer',
        name: 'Running on Variable Income',
        scenarioId: 'freelancer',
        coachTone: 'Direct',
        coachGreeting: "Freelance money is lumpy — that's just the reality. Let's build a buffer big enough that the slow months don't scare you.",
        dashboardEmphasis: 'bills',
    },
    'debt-recovery': {
        id: 'debt-recovery',
        name: 'Digging Out',
        scenarioId: 'debt-recovery',
        coachTone: 'Gentle',
        coachGreeting: "Getting out of debt is a slow game, but you're already playing it — which puts you ahead of most. Every dollar you put toward it matters more than you think.",
        dashboardEmphasis: 'bills',
    },
    'single-parent': {
        id: 'single-parent',
        name: 'Juggling It All',
        scenarioId: 'single-parent',
        coachTone: 'Gentle',
        coachGreeting: "You're managing a lot, and kid expenses make budgeting genuinely unpredictable. Let's build some breathing room so the next surprise bill doesn't derail everything.",
        dashboardEmphasis: 'bills',
    },
};

// ── Mapping logic ──────────────────────────────────────────────────────────

/**
 * Determines a user profile based on their interview answers.
 * 
 * situation options:
 *   'survival'    → "I'm barely making it to the next paycheck"
 *   'leaking'     → "I'm doing okay but I keep overspending"
 *   'high-earner' → "I make good money but have nothing saved"
 *   'stabilizing' → "I've been saving and want to stay on track"
 *   'rebuilt'     → "I'm in a good place — just curious"
 * 
 * concern options:
 *   'big-purchase' → "A big purchase I'm considering"
 *   'bills'        → "Bills piling up"
 *   'spending'     → "I just don't know where my money goes"
 *   'neutral'      → "Nothing specific, I just want to be better"
 * 
 * tonePreference options:
 *   'Gentle'  → "Be gentle — I'm stressed"
 *   'Direct'  → "Be straight with me"
 *   'No BS'   → "Don't sugarcoat anything"
 */
export function determineProfile(
    answers: UserProfile['interviewAnswers']
): UserProfile {
    const { situation, concern, tonePreference } = answers;

    // Special overrides: a big-purchase concern overrides situation for scenario selection
    if (concern === 'big-purchase' && (situation === 'stabilizing' || situation === 'rebuilt')) {
        const profileId: ProfileId = 'big-purchase';
        return {
            ...PROFILES[profileId],
            coachTone: tonePreference as UserProfile['coachTone'],
            interviewAnswers: answers,
        };
    }

    // Primary mapping from situation to profile ID
    const situationToProfile: Record<string, ProfileId> = {
        // Interview v2 IDs (from onboarding rewrite)
        'paycheck-to-paycheck': 'survival',
        'leaking': 'leaking',
        'high-earner': 'high-earner',
        'rebuilding': 'debt-recovery',
        'new-grad': 'new-grad',
        // Legacy / direct IDs
        'survival': 'survival',
        'stabilizing': 'stabilizing',
        'rebuilt': 'rebuilt',
        'freelancer': 'freelancer',
    };

    // Concern-based overrides: actual onboarding concern IDs
    // 'debt' concern pushes toward debt-recovery profile if not already severe
    if (concern === 'debt' && situation !== 'paycheck-to-paycheck') {
        return {
            ...PROFILES['debt-recovery'],
            coachTone: (tonePreference as UserProfile['coachTone']) || PROFILES['debt-recovery'].coachTone,
            interviewAnswers: answers,
        };
    }
    // 'no-savings' + stabilizing/rebuilt → suggest building safety net
    if (concern === 'no-savings' && (situation === 'stabilizing' || situation === 'rebuilt')) {
        const profileId: ProfileId = 'stabilizing';
        return {
            ...PROFILES[profileId],
            coachGreeting: "You're doing well — but a thin safety net is your one vulnerability. Let's fix that.",
            coachTone: (tonePreference as UserProfile['coachTone']) || PROFILES[profileId].coachTone,
            interviewAnswers: answers,
        };
    }

    const profileId: ProfileId = situationToProfile[situation] ?? 'stabilizing';
    const baseProfile = PROFILES[profileId];

    // Apply tone preference if explicitly set
    const resolvedTone = (tonePreference as UserProfile['coachTone']) || baseProfile.coachTone;

    // Override greeting for No BS tone — more direct versions
    let coachGreeting = baseProfile.coachGreeting;
    if (tonePreference === 'No BS') {
        const noBsGreetings: Partial<Record<ProfileId, string>> = {
            'survival': "Tight budget, I get it. No fluff from me — let's figure out exactly where you stand and what has to happen this week.",
            'leaking': "Money's coming in but leaving fast. Let's track it down, no excuses.",
            'high-earner': "High income, low safety net. That gap is the problem. Let's fix it.",
            'new-grad': "First real paycheck. Let's not waste it. Here's what matters right now.",
            'freelancer': "Freelance income is chaos if you let it be. Let's not let it be.",
        };
        coachGreeting = noBsGreetings[profileId] ?? coachGreeting;
    }

    // Override greeting for Gentle tone for normally Direct profiles
    if (tonePreference === 'Gentle' && profileId === 'leaking') {
        coachGreeting = "Hey — let's take a look at where things are going. No judgment. We'll figure it out together.";
    }
    if (tonePreference === 'Gentle' && profileId === 'high-earner') {
        coachGreeting = "You've worked hard to get here. Let's just make sure your money is working as hard as you are.";
    }

    return {
        ...baseProfile,
        coachTone: resolvedTone,
        coachGreeting,
        interviewAnswers: answers,
    };
}

/**
 * Returns the profile definition for a given profile ID.
 * Useful for displaying profile info without running the interview.
 */
export function getProfileById(id: ProfileId): Omit<UserProfile, 'interviewAnswers'> {
    return PROFILES[id];
}

/**
 * Returns all available profile IDs.
 */
export function getAllProfileIds(): ProfileId[] {
    return Object.keys(PROFILES) as ProfileId[];
}
