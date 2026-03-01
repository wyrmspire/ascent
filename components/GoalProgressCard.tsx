'use client';

import { motion } from 'motion/react';
import { Target, TrendingUp, Zap } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';

function getGoalOneLiner(percent: number, daysOnTrack: number): string {
    if (percent >= 100) return "You hit it. Set the next one.";
    if (percent >= 80) return "Almost there. Don't change a thing.";
    if (percent >= 50) return "Past the halfway point. Keep the pace.";
    if (daysOnTrack >= 5) return "You're consistent. That's how this works.";
    if (percent >= 20) return "Early days. You're building something real.";
    return "Every day you show up moves the number.";
}

export function GoalProgressCard() {
    const { getActiveGoal, getGoalProgressPercent, phaseState } = useAppStore();
    const router = useRouter();

    const goal = getActiveGoal();
    const percent = getGoalProgressPercent();

    if (!goal || goal.status === 'completed') return null;

    const oneLiner = getGoalOneLiner(percent, phaseState.cleanStreakDays);

    const goalIcon = goal.type === 'safety-net-days' ? Target
        : goal.type === 'spending-cut' ? TrendingUp
            : Zap;

    const Icon = goalIcon;

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => router.push('/settings')}
            className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm cursor-pointer hover:border-slate-300 transition-colors active:scale-[0.99]"
        >
            <div className="flex items-start gap-3">
                <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0">
                    <Icon size={16} className="text-indigo-600" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-0.5">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Your Goal</p>
                        <span className="text-xs font-semibold text-indigo-600">{percent}%</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mb-1 truncate">{goal.title}</p>

                    {/* Progress bar */}
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-2">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percent}%` }}
                            transition={{ delay: 0.2, duration: 0.8, ease: 'easeOut' }}
                            className="h-full rounded-full bg-indigo-500"
                        />
                    </div>

                    <p className="text-xs text-slate-500 italic">{oneLiner}</p>
                </div>
            </div>
        </motion.div>
    );
}
