'use client';

import { motion, useMotionValue, useTransform, animate } from 'motion/react';
import { CheckCircle2, Edit3 } from 'lucide-react';
import { Transaction, Category } from '@/lib/types';
import { useRef } from 'react';

interface SwipeTriageCardProps {
    tx: Transaction;
    categories: Category[];
    onApprove: (id: string, name: string) => void;
    onEdit: (tx: Transaction) => void;
}

function formatCurrency(cents: number): string {
    return `$${(Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function SwipeTriageCard({ tx, categories, onApprove, onEdit }: SwipeTriageCardProps) {
    const x = useMotionValue(0);
    const constraintRef = useRef<HTMLDivElement>(null);

    // Green tint on right swipe (approve), neutral on left (edit)
    const approveOpacity = useTransform(x, [0, 80], [0, 1]);
    const editOpacity = useTransform(x, [-80, 0], [1, 0]);
    const cardRotation = useTransform(x, [-150, 150], [-8, 8]);

    const category = categories.find(c => c.id === tx.categoryId);

    const handleDragEnd = () => {
        const current = x.get();
        if (current > 80) {
            // Swipe right → approve
            animate(x, 500, { duration: 0.3 });
            setTimeout(() => onApprove(tx.id, tx.merchantName), 300);
        } else if (current < -80) {
            // Swipe left → edit
            animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
            onEdit(tx);
        } else {
            // Snap back
            animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
        }
    };

    return (
        <div ref={constraintRef} className="relative">
            {/* Background action indicators */}
            <div className="absolute inset-0 rounded-2xl flex items-center justify-between px-6 overflow-hidden">
                <motion.div style={{ opacity: editOpacity }} className="flex items-center gap-2 text-slate-500">
                    <Edit3 size={18} />
                    <span className="text-sm font-medium">Edit</span>
                </motion.div>
                <motion.div style={{ opacity: approveOpacity }} className="flex items-center gap-2 text-emerald-600">
                    <span className="text-sm font-medium">Clear</span>
                    <CheckCircle2 size={18} />
                </motion.div>
            </div>

            {/* The card itself */}
            <motion.div
                drag="x"
                dragConstraints={{ left: -200, right: 200 }}
                dragElastic={0.15}
                style={{ x, rotate: cardRotation }}
                onDragEnd={handleDragEnd}
                className="relative z-10 bg-white border border-slate-100 rounded-2xl px-4 py-4 shadow-sm flex items-center gap-4 cursor-grab active:cursor-grabbing select-none"
                whileTap={{ scale: 0.99 }}
            >
                {/* Category color dot */}
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-sm font-semibold
          ${category?.colorKey === 'red' ? 'bg-red-100 text-red-700' :
                        category?.colorKey === 'amber' ? 'bg-amber-100 text-amber-700' :
                            category?.colorKey === 'green' ? 'bg-emerald-100 text-emerald-700' :
                                'bg-slate-100 text-slate-600'}`}
                >
                    {tx.merchantName.charAt(0)}
                </div>

                <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate">{tx.merchantName}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                        {category?.name ?? 'Uncategorized'} · {formatDate(tx.dateTime)}
                    </p>
                </div>

                <p className="font-semibold text-slate-900 text-sm shrink-0">{formatCurrency(tx.amountCents)}</p>
            </motion.div>
        </div>
    );
}
