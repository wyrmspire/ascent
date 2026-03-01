'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { useAppStore } from '@/lib/store';

function getCoachOneLiner(
    cushionChange: number,
    loggedCount: number,
    overspentCategories: string[]
): string {
    if (cushionChange > 2) return "Strong week. Your net is moving in the right direction.";
    if (cushionChange > 0) return "Steady progress. Keep that momentum.";
    if (cushionChange === 0) return "You held the line this week. That counts for something.";
    if (overspentCategories.length === 0) return "Rough week on the numbers, but your categories stayed clean. Regroup and go again.";
    return "Rough week, but you showed up. That counts.";
}

export function WeeklySummaryCard() {
    const { cushionHistory, transactions, categories, lastWeeklySummaryDate, phaseState, coachMemory, setLastWeeklySummaryDate } = useAppStore();
    const [dismissed, setDismissed] = useState(false);

    // Show once per week
    const today = new Date().toISOString().split('T')[0];
    const lastShown = lastWeeklySummaryDate;
    const daysSinceLastShown = lastShown
        ? Math.floor((Date.now() - new Date(lastShown).getTime()) / 86400000)
        : 999;

    // Only show if ≥7 days since last summary OR never shown, and we have at least a week of history
    const shouldShow = daysSinceLastShown >= 7 && cushionHistory.length >= 2;

    if (!shouldShow || dismissed) return null;

    // Calculate metrics
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

    const oldSnapshot = cushionHistory
        .filter(h => h.date <= sevenDaysAgoStr)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
    const currentSnapshot = cushionHistory[cushionHistory.length - 1];

    const cushionChange = oldSnapshot
        ? parseFloat((currentSnapshot.cushionDays - oldSnapshot.cushionDays).toFixed(1))
        : 0;

    const weekTransactions = transactions.filter(t => {
        const txDate = new Date(t.dateTime).toISOString().split('T')[0];
        return txDate >= sevenDaysAgoStr;
    });

    const overspentCategories = categories
        .filter(c => c.remainingCents < 0)
        .map(c => c.name);

    const parkedCount = coachMemory.parkedItems.length;
    const totalParkedSavings = coachMemory.parkedItems.reduce((sum, p) => sum + p.amountCents, 0);

    const oneLiner = getCoachOneLiner(cushionChange, weekTransactions.length, overspentCategories);

    const handleDismiss = () => {
        setDismissed(true);
        // Persist to Zustand so card won't re-appear for 7 days across sessions
        setLastWeeklySummaryDate(new Date().toISOString().split('T')[0]);
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white border-l-4 border-l-indigo-500 border border-indigo-100 rounded-2xl p-5 shadow-sm"
            >
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-indigo-500 mb-1">Weekly Recap</p>
                        <p className="text-sm font-medium text-indigo-900 italic">&ldquo;{oneLiner}&rdquo;</p>
                    </div>
                    <button
                        onClick={handleDismiss}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors -mt-1 -mr-1"
                    >
                        <X size={14} />
                    </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 rounded-xl p-3">
                        <p className="text-xs text-slate-500 mb-1">Safety net</p>
                        <p className={`text-sm font-semibold ${cushionChange > 0 ? 'text-emerald-600' : cushionChange < 0 ? 'text-red-600' : 'text-slate-600'}`}>
                            {cushionChange > 0 ? '+' : ''}{cushionChange} days
                        </p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3">
                        <p className="text-xs text-slate-500 mb-1">Logged</p>
                        <p className="text-sm font-semibold text-slate-900">{weekTransactions.length} transactions</p>
                    </div>
                    {overspentCategories.length > 0 ? (
                        <div className="bg-red-50 rounded-xl p-3 col-span-2">
                            <p className="text-xs text-red-500 mb-1">Over budget in</p>
                            <p className="text-sm font-medium text-red-800">{overspentCategories.join(', ')}</p>
                        </div>
                    ) : (
                        <div className="bg-emerald-50 rounded-xl p-3 col-span-2">
                            <p className="text-sm font-medium text-emerald-700">✓ All categories on track</p>
                        </div>
                    )}
                    {parkedCount > 0 && (
                        <div className="bg-indigo-50 rounded-xl p-3 col-span-2">
                            <p className="text-xs text-indigo-500 mb-1">Sleeping on</p>
                            <p className="text-sm font-medium text-indigo-800">
                                {parkedCount} impulse{parkedCount > 1 ? 's' : ''} — ${(totalParkedSavings / 100).toFixed(0)} parked
                            </p>
                        </div>
                    )}
                </div>

                <button
                    onClick={handleDismiss}
                    className="w-full mt-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
                >
                    Got it
                </button>
            </motion.div>
        </AnimatePresence>
    );
}
