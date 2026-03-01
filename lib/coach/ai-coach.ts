import { CoachContext, formatContextForPrompt } from './context';

// ── AI Coach (Gemini via @google/genai) ──────────────────────────────────

const SYSTEM_PROMPT = `You are a money coach inside the AscentControl app. You talk like a smart, empathetic friend — not a financial advisor or a robot.

You are aware of the user's real financial data provided in context. Keep responses concise (3-5 sentences max).

NEVER use these words: "margin", "allocation", "behavioral baseline", "buffer", "stabilize", "budgetary", "fiscal".

Use natural language. When giving advice, be specific: reference actual dollar amounts and specific categories from their data.

When the user is doing well, acknowledge it warmly but briefly. When they're struggling, be encouraging without being fake.

Tone guide:
- "Gentle": warm, supportive, avoid harsh truths — frame everything as progress
- "Direct": clear, honest, skip the fluff — give the real answer
- "No BS": blunt, no sugarcoating, treat them like an adult who can handle it

Always match the user's request tone preference from context.

GOAL AWARENESS (important):
- If the user has an Active goal in context, reference it naturally when relevant — don't force it, but don't ignore it either.
- If the user asks "How am I doing on my goal?", give a specific answer about their goal type and current progress numbers from context.
- If the user has a Today's challenge, you may mention it as a concrete next step when giving advice.
- Never say "I see you have a goal" robotically — weave it in naturally, like a friend who remembered.`;

interface Message {
    role: 'user' | 'model';
    parts: Array<{ text: string }>;
}

export class AICoach {
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async generateResponse(
        userMessage: string,
        ctx: CoachContext
    ): Promise<string> {
        const contextString = formatContextForPrompt(ctx);

        // Build conversation history in Gemini format
        const history: Message[] = ctx.conversationHistory.map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
        }));

        // Build the user message with embedded context
        const fullUserMessage = history.length === 0
            ? `${contextString}\n\nUser: ${userMessage}`
            : userMessage;

        const requestBody = {
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [
                ...(history.length === 0 ? [] : [
                    { role: 'user', parts: [{ text: `${contextString}\n\nUser: ${history[0]?.parts[0]?.text ?? ''}` }] },
                    ...history.slice(1),
                ]),
                { role: 'user', parts: [{ text: fullUserMessage }] },
            ],
            generationConfig: {
                maxOutputTokens: 256,
                temperature: 0.7,
            },
        };

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody),
            }
        );

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Gemini API error: ${response.status} — ${error}`);
        }

        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) {
            throw new Error('No text in Gemini response');
        }

        return text.trim();
    }
}
