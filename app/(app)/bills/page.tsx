'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Receipt, Clock, AlertTriangle, CheckCircle2, ChevronRight, Calendar } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useToast } from '@/components/Toast';
import { Obligation } from '@/lib/types';

function getDaysUntil(nextDueDate: string): number {
    return Math.ceil((new Date(nextDueDate).getTime() - Date.now()) / 86400000);
}

function formatCurrency(cents: number): string {
    return `$${(Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function BillUrgencyBadge({ daysUntil }: { daysUntil: number }) {
    if (daysUntil <= 1) {
        return (
            <span className="flex items-center gap-1 text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                <AlertTriangle size={10} />
                Due {daysUntil <= 0 ? 'today' : 'tomorrow'}
            </span>
        );
    }
    if (daysUntil <= 3) {
        return (
            <span className="flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                <Clock size={10} />
                In {daysUntil} days
            </span>
        );
    }
    return (
        <span className="flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
            <Calendar size={10} />
            In {daysUntil} days
        </span>
    );
}

function BillCard({ obligation, cushionDaysPerDollar, onMarkPaid }: {
    obligation: Obligation;
    cushionDaysPerDollar: number;
    onMarkPaid: (id: string, name: string) => void;
}) {
    const daysUntil = getDaysUntil(obligation.nextDueDate);
    const cushionImpact = (obligation.amountCents / 100) * cushionDaysPerDollar;

    const borderColor = daysUntil <= 1
        ? 'border-red-200 bg-red-50/30'
        : daysUntil <= 3
            ? 'border-amber-200 bg-amber-50/30'
            : 'border-slate-100 bg-white';

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -20, scale: 0.97 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={`rounded-2xl border ${borderColor} p-4 shadow-sm`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-slate-900 truncate">{obligation.name}</span>
                        <BillUrgencyBadge daysUntil={daysUntil} />
                    </div>
                    <div className="flex items-baseline gap-3">
                        <span className="text-2xl font-bold text-slate-900">
                            {formatCurrency(obligation.amountCents)}
                        </span>
                    </div>
                    {/* Cushion impact */}
                    <p className="text-xs text-slate-500 mt-1.5">
                        Takes{' '}
                        <span className="font-medium text-amber-600">{cushionImpact.toFixed(1)} days</span>
                        {' '}off your safety net
                    </p>
                </div>

                <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onMarkPaid(obligation.id, obligation.name)}
                    className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-colors shrink-0"
                >
                    <CheckCircle2 size={14} />
                    Paid
                </motion.button>
            </div>
        </motion.div>
    );
}

export default function BillsPage() {
    const { obligations, getCushionSnapshot, markBillPaid, addTransaction, accounts, categories } = useAppStore();
    const { addToast } = useToast();
    const [paidBillIds, setPaidBillIds] = useState<Set<string>>(new Set());

    const snapshot = getCushionSnapshot();

    // Sort obligations by next due date
    const sortedObligations = useMemo(() => {
        return [...obligations]
            .filter(o => !paidBillIds.has(o.id))
            .sort((a, b) =>
                new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime()
            );
    }, [obligations, paidBillIds]);

    // Calculate total upcoming (next 30 days)
    const totalUpcomingCents = useMemo(() => {
        const thirtyDays = Date.now() + 30 * 86400000;
        return sortedObligations
            .filter(o => new Date(o.nextDueDate).getTime() <= thirtyDays)
            .reduce((sum, o) => sum + o.amountCents, 0);
    }, [sortedObligations]);

    // Cushion days per dollar (for impact calculation)
    const cushionDaysPerDollar =
        snapshot.dailyBurnCents > 0 ? 1 / (snapshot.dailyBurnCents / 100) : 0;

    // Safety net covers bills?
    const coversAll = snapshot.liquidCents >= totalUpcomingCents;

    function handleMarkPaid(id: string, name: string, amountCents: number) {
        markBillPaid(id);
        setPaidBillIds(prev => new Set([...prev, id]));

        // Create a matching cleared transaction
        const checkingAccount = accounts.find(a => a.type === 'checking') || accounts[0];
        const billsCategory = categories.find(c => c.group === 'Bills') || categories[0];
        if (checkingAccount && billsCategory) {
            addTransaction({
                dateTime: new Date().toISOString(),
                amountCents: -Math.abs(amountCents),
                merchantName: name,
                categoryId: billsCategory.id,
                accountId: checkingAccount.id,
                status: 'cleared',
            });
        }

        addToast(`${name} marked paid \u2713`, 'success');
    }

    // Group by urgency
    const urgent = sortedObligations.filter(o => getDaysUntil(o.nextDueDate) <= 3);
    const upcoming = sortedObligations.filter(o => getDaysUntil(o.nextDueDate) > 3);

    return (
        <div className="min-h-screen bg-slate-50 pb-8">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 px-5 pt-14 pb-6">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-indigo-100 rounded-2xl flex items-center justify-center">
                        <Receipt size={20} className="text-indigo-600" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">Upcoming Bills</h1>
                        <p className="text-sm text-slate-500">
                            {sortedObligations.length} bill{sortedObligations.length !== 1 ? 's' : ''} coming up
                        </p>
                    </div>
                </div>

                {/* Summary banner */}
                <div className={`rounded-2xl p-4 ${coversAll ? 'bg-emerald-50 border border-emerald-100' : 'bg-red-50 border border-red-100'}`}>
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-700">This month in bills</p>
                            <p className="text-2xl font-bold text-slate-900 mt-0.5">
                                {formatCurrency(totalUpcomingCents)}
                            </p>
                        </div>
                        <div className="text-right">
                            {coversAll ? (
                                <span className="flex items-center gap-1.5 text-emerald-700 text-sm font-semibold">
                                    <CheckCircle2 size={16} />
                                    You're covered
                                </span>
                            ) : (
                                <span className="flex items-center gap-1.5 text-red-600 text-sm font-semibold">
                                    <AlertTriangle size={16} />
                                    Tight
                                </span>
                            )}
                            <p className="text-xs text-slate-500 mt-1">
                                Safety net: {snapshot.cushionDays.toFixed(1)} days
                            </p>
                        </div>
                    </div>

                    {/* Progress bar — safety net vs bills */}
                    <div className="mt-3">
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, (snapshot.liquidCents / Math.max(totalUpcomingCents, 1)) * 100)}%` }}
                                transition={{ delay: 0.3, duration: 0.8, ease: 'easeOut' }}
                                className={`h-full rounded-full ${coversAll ? 'bg-emerald-500' : 'bg-red-400'}`}
                            />
                        </div>
                        <div className="flex justify-between mt-1">
                            <p className="text-[10px] text-slate-400">Available: {formatCurrency(snapshot.liquidCents)}</p>
                            <p className="text-[10px] text-slate-400">Bills: {formatCurrency(totalUpcomingCents)}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bill list */}
            <div className="px-5 mt-5 space-y-5">
                {/* Urgent bills */}
                {urgent.length > 0 && (
                    <div>
                        <h2 className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-3 px-1">
                            ⚠ Due Soon
                        </h2>
                        <div className="space-y-3">
                            <AnimatePresence mode="popLayout">
                                {urgent.map(o => (
                                    <BillCard
                                        key={o.id}
                                        obligation={o}
                                        cushionDaysPerDollar={cushionDaysPerDollar}
                                        onMarkPaid={(id, name) => handleMarkPaid(id, name, o.amountCents)}
                                    />
                                ))}
                            </AnimatePresence>
                        </div>
                    </div>
                )}

                {/* Upcoming bills */}
                {upcoming.length > 0 && (
                    <div>
                        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-1">
                            Coming Up
                        </h2>
                        <div className="space-y-3">
                            <AnimatePresence mode="popLayout">
                                {upcoming.map(o => (
                                    <BillCard
                                        key={o.id}
                                        obligation={o}
                                        cushionDaysPerDollar={cushionDaysPerDollar}
                                        onMarkPaid={(id, name) => handleMarkPaid(id, name, o.amountCents)}
                                    />
                                ))}
                            </AnimatePresence>
                        </div>
                    </div>
                )}

                {/* Empty state — no bills due in next 7 days */}
                {sortedObligations.filter(o => getDaysUntil(o.nextDueDate) <= 7).length === 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-16"
                    >
                        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 size={28} className="text-emerald-500" />
                        </div>
                        <p className="font-semibold text-slate-900">All bills cleared!</p>
                        <p className="text-sm text-slate-500 mt-1">No upcoming bills to worry about.</p>
                    </motion.div>
                )}
            </div>
        </div>
    );
}
