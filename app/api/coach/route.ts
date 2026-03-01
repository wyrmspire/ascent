import { NextRequest, NextResponse } from 'next/server';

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

export async function POST(request: NextRequest) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        return NextResponse.json(
            { error: 'GEMINI_API_KEY not configured' },
            { status: 503 }
        );
    }

    let body: { message: string; contextString: string; history: Array<{ role: string; content: string }> };

    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const { message, contextString, history = [] } = body;

    // Build Gemini conversation history
    interface GeminiMessage {
        role: string;
        parts: Array<{ text: string }>;
    }

    const geminiHistory: GeminiMessage[] = history.slice(-10).map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
    }));

    // First message includes context
    const fullUserMessage =
        geminiHistory.length === 0
            ? `${contextString}\n\nUser: ${message}`
            : message;

    const contents = [
        ...(geminiHistory.length > 0
            ? [
                {
                    role: 'user',
                    parts: [{ text: `${contextString}\n\nUser: ${geminiHistory[0]?.parts?.[0]?.text ?? ''}` }],
                },
                ...geminiHistory.slice(1),
            ]
            : []),
        { role: 'user', parts: [{ text: fullUserMessage }] },
    ];

    const requestBody = {
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
            maxOutputTokens: 256,
            temperature: 0.7,
        },
    };

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody),
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[Coach API] Gemini error:', response.status, errorText);
            return NextResponse.json(
                { error: `Gemini API error: ${response.status}` },
                { status: 502 }
            );
        }

        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) {
            return NextResponse.json(
                { error: 'No response from Gemini' },
                { status: 502 }
            );
        }

        return NextResponse.json({ response: text.trim() });
    } catch (err) {
        console.error('[Coach API] Fetch error:', err);
        return NextResponse.json(
            { error: 'Failed to reach Gemini API' },
            { status: 503 }
        );
    }
}
