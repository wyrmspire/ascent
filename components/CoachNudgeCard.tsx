'use client';

import { motion, AnimatePresence } from 'motion/react';
import { Brain, X, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { Nudge } from '@/lib/coach/nudges';

interface Props {
    nudge: Nudge;
    onDismiss: () => void;
}

export function CoachNudgeCard({ nudge, onDismiss }: Props) {
    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="relative bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex gap-3"
            >
                {/* Coach icon */}
                <div className="shrink-0 w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                    <Brain size={18} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-800 leading-snug">{nudge.message}</p>

                    {nudge.ctaLabel && (
                        <Link
                            href={nudge.ctaPrompt
                                ? `/coach?prompt=${encodeURIComponent(nudge.ctaPrompt)}`
                                : '/coach'
                            }
                            className="inline-flex items-center gap-1 mt-2 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
                        >
                            <MessageSquare size={12} />
                            {nudge.ctaLabel}
                        </Link>
                    )}
                </div>

                {/* Dismiss */}
                <button
                    onClick={onDismiss}
                    className="shrink-0 w-7 h-7 rounded-full hover:bg-indigo-200 flex items-center justify-center text-indigo-400 hover:text-indigo-600 transition-colors"
                    aria-label="Dismiss"
                >
                    <X size={14} />
                </button>
            </motion.div>
        </AnimatePresence>
    );
}
