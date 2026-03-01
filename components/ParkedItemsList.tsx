'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Timer, X, ThumbsUp, PartyPopper } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { useAppStore } from '@/lib/store';
import { Haptic } from '@/lib/haptics';

function formatCountdown(parkedAt: string): { display: string; expired: boolean } {
    const now = Date.now();
    const parkedTime = new Date(parkedAt).getTime();
    const fortyEightHours = 48 * 60 * 60 * 1000;
    const elapsed = now - parkedTime;
    const remaining = fortyEightHours - elapsed;

    if (remaining <= 0) {
        return { display: 'Expired', expired: true };
    }

    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);

    if (hours > 0) return { display: `${hours}h ${minutes}m left`, expired: false };
    return { display: `${minutes}m left`, expired: false };
}

interface CelebrationState {
    show: boolean;
    amount: number;
    name: string;
}

export function ParkedItemsList() {
    const { coachMemory, removeParkedItem } = useAppStore();
    const { addToast } = useToast();
    const [tick, setTick] = useState(0);
    const [celebration, setCelebration] = useState<CelebrationState>({ show: false, amount: 0, name: '' });

    // Update countdown every minute
    useEffect(() => {
        const interval = setInterval(() => setTick(t => t + 1), 60000);
        return () => clearInterval(interval);
    }, []);

    const handlePass = useCallback((id: string, name: string, amountCents: number) => {
        Haptic.Trill();
        removeParkedItem(id);
        setCelebration({ show: true, amount: amountCents, name });
    }, [removeParkedItem]);

    const handleDismissCelebration = useCallback(() => {
        setCelebration({ show: false, amount: 0, name: '' });
    }, []);

    const items = coachMemory.parkedItems;

    return (
        <>
            {items.length > 0 && (
                <div className="space-y-3">
                    <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500 flex items-center gap-2">
                        <Timer size={12} /> Sleeping On It
                    </h2>

                    <AnimatePresence>
                        {items.map(item => {
                            const { display, expired } = formatCountdown(item.parkedAt);

                            return (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, x: 40 }}
                                    className={`rounded-2xl border p-4 ${expired
                                        ? 'bg-indigo-50 border-indigo-200'
                                        : 'bg-white border-slate-200'
                                        }`}
                                >
                                    <div className="flex items-start justify-between gap-3 mb-2">
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-slate-900 truncate">{item.name}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-sm font-medium text-slate-700">
                                                    ${(item.amountCents / 100).toFixed(0)}
                                                </span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${expired
                                                    ? 'bg-indigo-100 text-indigo-700'
                                                    : 'bg-amber-100 text-amber-700'
                                                    }`}>
                                                    {display}
                                                </span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                removeParkedItem(item.id);
                                                addToast('Removed', 'info');
                                            }}
                                            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>

                                    {expired && (
                                        <div className="border-t border-indigo-200 pt-3 mt-1 space-y-2">
                                            <p className="text-sm text-indigo-700 font-medium">
                                                You wanted this 2 days ago. Still want it, or did the urge pass?
                                            </p>
                                            <button
                                                onClick={() => handlePass(item.id, item.name, item.amountCents)}
                                                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
                                            >
                                                <ThumbsUp size={14} />
                                                I passed on it ✓
                                            </button>
                                        </div>
                                    )}
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>
            )}

            {/* ── CELEBRATION MODAL (5.4) ──────────────────────────────────────── */}
            <AnimatePresence>
                {celebration.show && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={handleDismissCelebration}
                            className="fixed inset-0 bg-black/50 z-50"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.85, y: 40 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            transition={{ type: 'spring', damping: 22, stiffness: 300 }}
                            className="fixed inset-x-4 top-1/4 bg-white rounded-3xl p-8 z-50 shadow-2xl text-center max-w-sm mx-auto"
                        >
                            <motion.div
                                initial={{ scale: 0.5, rotate: -20 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{ type: 'spring', delay: 0.1, stiffness: 400, damping: 12 }}
                                className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6"
                            >
                                <PartyPopper size={36} className="text-emerald-600" />
                            </motion.div>

                            <motion.h2
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                                className="text-2xl font-semibold text-slate-900 mb-2"
                            >
                                You just saved ${(celebration.amount / 100).toFixed(0)}
                            </motion.h2>

                            <motion.p
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                className="text-sm text-slate-500 leading-relaxed mb-8"
                            >
                                You wanted this 2 days ago. The urge passed and you didn&apos;t buy it.
                                That&apos;s real self-control. That&apos;s the whole game.
                            </motion.p>

                            <motion.button
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                                onClick={handleDismissCelebration}
                                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-semibold text-sm hover:bg-emerald-700 transition-colors"
                            >
                                Hell yeah 🔥
                            </motion.button>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
