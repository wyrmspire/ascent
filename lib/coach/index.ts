import { CoachContext } from './context';
import { AICoach } from './ai-coach';
import { MockCoach } from './mock-coach';

export { buildCoachContext } from './context';
export type { CoachContext } from './context';

// ── Unified coach interface ────────────────────────────────────────────────

interface Coach {
    generateResponse(message: string, ctx: CoachContext): Promise<string>;
}

// ── Coach factory ─────────────────────────────────────────────────────────

let _cachedCoach: Coach | null = null;

export function getCoach(): Coach {
    if (_cachedCoach) return _cachedCoach;

    // Check for API key (server-side or public client-side)
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (apiKey) {
        _cachedCoach = {
            generateResponse: (message, ctx) =>
                new AICoach(apiKey).generateResponse(message, ctx),
        };
        return _cachedCoach;
    }

    // Fallback to mock coach
    console.warn('[Coach] No NEXT_PUBLIC_GEMINI_API_KEY found — using mock coach.');
    _cachedCoach = {
        generateResponse: async (message, ctx) => MockCoach.generateResponse(message, ctx),
    };
    return _cachedCoach;
}

/**
 * Generate a coach response. Convenience wrapper.
 */
export async function generateCoachMessage(
    message: string,
    ctx: CoachContext
): Promise<string> {
    return getCoach().generateResponse(message, ctx);
}
