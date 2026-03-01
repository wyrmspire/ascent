'use client';

import { motion } from 'motion/react';
import { Zap, CheckCircle2, Loader2 } from 'lucide-react';
import { Challenge } from '@/lib/types';

interface Props {
    challenge: Challenge;
    onAccept: () => void;
    onComplete: () => void;
}

export function ChallengeCard({ challenge, onAccept, onComplete }: Props) {
    const isOpen = challenge.status === 'open';
    const isAccepted = challenge.status === 'accepted';
    const isCompleted = challenge.status === 'completed';

    if (isCompleted) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3"
            >
                <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                <div>
                    <p className="text-sm font-medium text-emerald-800">Challenge done ✓</p>
                    <p className="text-xs text-emerald-600 mt-0.5">{challenge.title}</p>
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-2xl p-4 border ${isAccepted
                    ? 'bg-amber-50 border-amber-200'
                    : 'bg-white border-slate-200'
                }`}
        >
            <div className="flex items-start gap-3">
                {/* Icon */}
                <div className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${isAccepted ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'
                    }`}>
                    {isAccepted ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                            Today's Challenge
                        </span>
                        {isAccepted && (
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-amber-500">
                                · In progress
                            </span>
                        )}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{challenge.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{challenge.description}</p>
                </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 mt-3 pl-12">
                {isOpen && (
                    <button
                        onClick={onAccept}
                        className="flex-1 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-700 transition-colors"
                    >
                        I'll try it
                    </button>
                )}
                {(isOpen || isAccepted) && (
                    <button
                        onClick={onComplete}
                        className={`py-2 text-xs font-semibold rounded-xl transition-colors ${isAccepted
                                ? 'flex-1 bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'px-4 border border-slate-200 text-slate-600 hover:border-slate-400'
                            }`}
                    >
                        Done ✓
                    </button>
                )}
            </div>
        </motion.div>
    );
}
