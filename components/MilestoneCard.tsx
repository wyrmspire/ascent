'use client';

import { motion, AnimatePresence } from 'motion/react';
import { X, Star, Zap, Target } from 'lucide-react';
import { useEffect } from 'react';
import { Milestone } from '@/lib/milestones';

interface MilestoneCardProps {
    milestone: Milestone;
    onDismiss: () => void;
}

const icons = {
    streak: Star,
    target: Target,
    triage: Zap,
    savings: Star,
};

const colorStyles = {
    emerald: {
        container: 'bg-emerald-50 border-emerald-300',
        icon: 'text-emerald-600 bg-emerald-100',
        title: 'text-emerald-900',
        text: 'text-emerald-800',
        glow: 'shadow-emerald-100',
        dismiss: 'text-emerald-600 hover:text-emerald-900',
    },
    indigo: {
        container: 'bg-indigo-50 border-indigo-300',
        icon: 'text-indigo-600 bg-indigo-100',
        title: 'text-indigo-900',
        text: 'text-indigo-800',
        glow: 'shadow-indigo-100',
        dismiss: 'text-indigo-600 hover:text-indigo-900',
    },
    amber: {
        container: 'bg-amber-50 border-amber-300',
        icon: 'text-amber-600 bg-amber-100',
        title: 'text-amber-900',
        text: 'text-amber-800',
        glow: 'shadow-amber-100',
        dismiss: 'text-amber-600 hover:text-amber-900',
    },
};

export function MilestoneCard({ milestone, onDismiss }: MilestoneCardProps) {
    const styles = colorStyles[milestone.color];
    const Icon = icons[milestone.type];

    // Auto-dismiss after 5 seconds
    useEffect(() => {
        const timer = setTimeout(onDismiss, 5000);
        return () => clearTimeout(timer);
    }, [onDismiss]);

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className={`rounded-2xl border-2 p-5 shadow-lg ${styles.container} ${styles.glow}`}
        >
            <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${styles.icon}`}>
                    <Icon size={20} />
                </div>
                <div className="flex-1 min-w-0">
                    <p className={`text-xs font-medium uppercase tracking-wider mb-0.5 opacity-60 ${styles.title}`}>
                        Milestone
                    </p>
                    <h3 className={`font-semibold text-base leading-tight mb-1 ${styles.title}`}>
                        {milestone.title}
                    </h3>
                    <p className={`text-sm leading-relaxed ${styles.text}`}>
                        {milestone.message}
                    </p>
                </div>
                <button
                    onClick={onDismiss}
                    className={`shrink-0 p-1 rounded-full transition-colors ${styles.dismiss}`}
                >
                    <X size={16} />
                </button>
            </div>

            {/* Progress bar representing auto-dismiss */}
            <motion.div
                className="mt-4 h-0.5 rounded-full bg-current opacity-20"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 5, ease: 'linear' }}
                style={{ transformOrigin: 'left' }}
            />
        </motion.div>
    );
}
