'use client';

import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Settings2, Loader2 } from 'lucide-react';
import { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { TutorialPopup } from '@/components/TutorialPopup';
import { useToast } from '@/components/Toast';
import { buildCoachContext, formatContextForPrompt } from '@/lib/coach/context';
import { MockCoach } from '@/lib/coach/mock-coach';
import { Target } from 'lucide-react';

interface Message {
  role: 'user' | 'coach';
  text: string;
}

const STORAGE_KEY = 'ascent-coach-messages';

const QUICK_PROMPTS = [
  'Where did I leak money?',
  'How am I doing on my goal?',
  'How do I grow my safety net?',
  'What bills are coming up?',
] as const;

function CoachContent() {
  const state = useAppStore();
  const { coachMemory, setTone, tutorials, markTutorialSeen, profile } = state;
  const { addToast } = useToast();
  const searchParams = useSearchParams();

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showGoalContext, setShowGoalContext] = useState(true);

  const getInitialMessages = useCallback((): Message[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch { /* ignore */ }

    // Profile-specific greeting or default
    const greeting = profile?.coachGreeting ?? "Hey — what's on your mind? I can help you figure out your money situation.";
    return [{ role: 'coach', text: greeting }];
  }, [profile]);

  // Start empty to avoid SSR/client hydration mismatch; populate after mount
  const [messages, setMessages] = useState<Message[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!hydrated) {
      setMessages(getInitialMessages());
      setHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Persist messages to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && messages.length > 1) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    }
  }, [messages]);

  // Tutorial timer
  useEffect(() => {
    if (!tutorials.coachIntro) {
      const timer = setTimeout(() => setShowTutorial(true), 800);
      return () => clearTimeout(timer);
    }
  }, [tutorials.coachIntro]);

  const handleCloseTutorial = () => {
    setShowTutorial(false);
    markTutorialSeen('coachIntro');
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Handle ?prompt= deep-link (e.g. from nudge cards with pre-loaded message)
  useEffect(() => {
    const promptParam = searchParams.get('prompt');
    if (promptParam && messages.length <= 1) {
      // Small delay so the page renders first
      const timer = setTimeout(() => handleSend(decodeURIComponent(promptParam)), 600);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSend = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = { role: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const coachCtx = buildCoachContext(state, messages.map(m => ({
      role: m.role === 'coach' ? 'assistant' : 'user',
      content: m.text,
    })));

    try {
      // Try the server-side API route first
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          contextString: formatContextForPrompt(coachCtx),
          history: messages.slice(-10).map(m => ({
            role: m.role === 'coach' ? 'assistant' : 'user',
            content: m.text,
          })),
        }),
      });

      let responseText: string;

      if (response.ok) {
        const data = await response.json();
        responseText = data.response;
      } else {
        // Fallback to mock coach with toast notification
        console.warn('[Coach] API route failed, falling back to mock coach');
        addToast('Coach is thinking... try again in a moment', 'warning');
        responseText = MockCoach.generateResponse(text, coachCtx);
      }

      setMessages(prev => [...prev, { role: 'coach', text: responseText }]);
    } catch (err) {
      console.error('[Coach] Error:', err);
      // Fallback to mock
      const fallback = MockCoach.generateResponse(text, coachCtx);
      setMessages(prev => [...prev, { role: 'coach', text: fallback }]);
      addToast("Coach is thinking... try again in a moment", 'warning');
    } finally {
      setIsLoading(false);
    }
  };

  // Cycle through tone options
  const cycleTone = () => {
    const order: Array<typeof coachMemory.tone> = ['Gentle', 'Direct', 'No BS'];
    const currentIndex = order.indexOf(coachMemory.tone);
    const next = order[(currentIndex + 1) % order.length];
    setTone(next);
    addToast(`Tone set to ${next}`, 'info');
  };

  const toneColors = {
    'Gentle': 'text-emerald-600',
    'Direct': 'text-indigo-600',
    'No BS': 'text-red-500',
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Header */}
      <header className="flex justify-between items-center px-6 pt-14 pb-4 bg-white border-b border-slate-100 shadow-sm z-10">
        <div>
          <h1 className="text-xl font-medium tracking-tight">Your Money Coach</h1>
          <p className="text-xs text-slate-400 mt-0.5">Knows your numbers · Always honest</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold uppercase tracking-wider ${toneColors[coachMemory.tone]}`}>
            {coachMemory.tone}
          </span>
          <button
            onClick={cycleTone}
            className="p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
            title="Switch tone"
          >
            <Settings2 size={16} />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 ${msg.role === 'user'
                  ? 'bg-slate-900 text-white rounded-tr-sm'
                  : 'bg-white border border-slate-200 text-slate-900 rounded-tl-sm shadow-sm'
                  }`}
              >
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="flex justify-start"
            >
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm shadow-sm px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <motion.span
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1.2, repeat: Infinity, delay: 0 }}
                    className="w-2 h-2 bg-slate-400 rounded-full"
                  />
                  <motion.span
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
                    className="w-2 h-2 bg-slate-400 rounded-full"
                  />
                  <motion.span
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 1.2, repeat: Infinity, delay: 0.4 }}
                    className="w-2 h-2 bg-slate-400 rounded-full"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-5 pb-2 overflow-x-auto flex gap-2 no-scrollbar">
        {QUICK_PROMPTS.map(prompt => (
          <button
            key={prompt}
            onClick={() => handleSend(prompt)}
            disabled={isLoading}
            className="shrink-0 bg-white border border-slate-200 text-slate-600 px-4 py-2 rounded-full text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Goal context strip — reminds user the coach knows their goal */}
      {(() => {
        const activeGoal = state.getActiveGoal();
        if (!activeGoal || !showGoalContext) return null;
        return (
          <div className="mx-5 mb-2 px-3 py-2 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Target size={12} className="text-indigo-500 shrink-0" />
              <p className="text-xs text-indigo-700 truncate">
                Goal: <span className="font-medium">{activeGoal.title}</span>
              </p>
            </div>
            <button
              onClick={() => setShowGoalContext(false)}
              className="text-indigo-400 hover:text-indigo-600 text-xs shrink-0"
            >
              ✕
            </button>
          </div>
        );
      })()}
      {/* Input Area */}
      <div className="px-5 pt-2 pb-4 bg-white border-t border-slate-100">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend(input)}
            placeholder="Ask your coach anything..."
            disabled={isLoading}
            className="w-full bg-slate-50 border border-slate-200 rounded-full py-3 pl-5 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:opacity-60"
          />
          <button
            onClick={() => handleSend(input)}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900 text-white hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
      </div>

      <TutorialPopup
        isOpen={showTutorial}
        title="Your Money Coach"
        description="Your coach knows your numbers — your safety net, your spending, your upcoming bills. Ask it anything. It speaks human, not finance-speak."
        onClose={handleCloseTutorial}
        onDoNotShowAgain={handleCloseTutorial}
      />
    </div>
  );
}

export default function CoachPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col h-full bg-slate-50 items-center justify-center">
        <Loader2 className="animate-spin text-slate-400" size={32} />
      </div>
    }>
      <CoachContent />
    </Suspense>
  );
}
