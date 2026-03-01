'use client';

import { useAppStore } from '@/lib/store';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export function CategoryHealthScan() {
    const { categories } = useAppStore();

    // Find the most at-risk category
    const scoredCategories = categories
        .filter(c => c.budgetedCents > 0)
        .map(c => ({
            ...c,
            pct: c.budgetedCents > 0 ? (c.spentCents / c.budgetedCents) * 100 : 0,
        }))
        .sort((a, b) => b.pct - a.pct);

    const hotspot = scoredCategories[0];

    // Only show if something is ≥70% spent or already over
    if (!hotspot || hotspot.pct < 70) return null;

    const isOver = hotspot.remainingCents < 0;
    const overAmount = Math.abs(hotspot.remainingCents / 100).toFixed(0);
    const remainingAmount = (hotspot.remainingCents / 100).toFixed(0);

    return (
        <Link href="/budget">
            <div className={`rounded-2xl border p-4 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow ${isOver
                    ? 'bg-red-50 border-red-200'
                    : 'bg-amber-50 border-amber-200'
                }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isOver ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                    }`}>
                    {isOver ? <AlertTriangle size={16} /> : <AlertTriangle size={16} />}
                </div>
                <p className={`text-sm font-medium flex-1 ${isOver ? 'text-red-800' : 'text-amber-800'}`}>
                    {isOver
                        ? `${hotspot.name} is $${overAmount} over budget.`
                        : `${hotspot.name} is at ${hotspot.pct.toFixed(0)}% — $${remainingAmount} left this month.`
                    }
                </p>
            </div>
        </Link>
    );
}
