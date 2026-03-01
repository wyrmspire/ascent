'use client';

import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/components/Toast';
import type { CycleType } from '@/lib/types';

const CYCLE_OPTIONS = [
  { id: 'monthly', label: 'Monthly', sub: 'Resets every 1st' },
  { id: 'payCycle', label: 'Pay Cycle', sub: 'Resets on your pay date' },
  { id: 'rolling30', label: 'Rolling 30 Days', sub: 'Always looks back 30 days' },
] as const;

export default function BudgetPage() {
  const { categories, transactions, updateCategoryBudget, budgetCycleView, setBudgetCycleView } = useAppStore();
  const { addToast } = useToast();

  // Budget cycle state — persisted in Zustand
  const cycleType = budgetCycleView;
  const [showCycleSheet, setShowCycleSheet] = useState(false);

  // "Plan This Money" sheet state
  const [showAllocateSheet, setShowAllocateSheet] = useState(false);
  const [draftBudgets, setDraftBudgets] = useState<Record<string, number>>({});

  // Compute the start-of-window date for the selected cycle
  const now = new Date();
  const cycleStart = (() => {
    if (cycleType === 'monthly') {
      return new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (cycleType === 'payCycle') {
      // Approximate: last 14 days as a stand-in pay cycle
      const d = new Date(now); d.setDate(d.getDate() - 14); return d;
    } else {
      // rolling30
      const d = new Date(now); d.setDate(d.getDate() - 30); return d;
    }
  })();

  // Sum cleared transactions per category within the window
  const spentByCat = transactions
    .filter(t => t.status === 'cleared' && t.amountCents < 0 && new Date(t.dateTime) >= cycleStart)
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.categoryId] = (acc[t.categoryId] || 0) + Math.abs(t.amountCents);
      return acc;
    }, {});

  // Build view-categories with computed spent/remaining for current window
  const viewCategories = categories.map(c => {
    const spent = spentByCat[c.id] ?? 0;
    const remaining = c.budgetedCents - spent;
    return { ...c, spentCents: spent, remainingCents: remaining };
  });

  // Real remaining: total budgeted - total spent across all categories
  const totalBudgetedCents = viewCategories.reduce((sum, c) => sum + c.budgetedCents, 0);
  const totalSpentCents = viewCategories.reduce((sum, c) => sum + c.spentCents, 0);
  const remainingCents = totalBudgetedCents - totalSpentCents;
  const isOverBudget = remainingCents < 0;

  // "Left to plan" = sum of positive remainders
  const unallocated = viewCategories.reduce((sum, c) => sum + Math.max(0, c.remainingCents), 0);

  const openAllocate = () => {
    // Pre-populate with current budgets
    const init: Record<string, number> = {};
    categories.forEach(c => { init[c.id] = c.budgetedCents / 100; });
    setDraftBudgets(init);
    setShowAllocateSheet(true);
  };

  const handleSaveBudgets = () => {
    categories.forEach(c => {
      const newVal = draftBudgets[c.id];
      if (newVal !== undefined && newVal * 100 !== c.budgetedCents) {
        updateCategoryBudget(c.id, Math.round(newVal * 100));
      }
    });
    setShowAllocateSheet(false);
    addToast('Budget updated ✓', 'success');
  };

  const totalDraft = Object.values(draftBudgets).reduce((sum, v) => sum + (v || 0), 0);

  const currentCycleLabel = CYCLE_OPTIONS.find(o => o.id === cycleType)?.label || 'Monthly';

  return (
    <div className="p-6 space-y-6">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-medium tracking-tight">Budget</h1>
        <button
          onClick={() => setShowCycleSheet(true)}
          className="flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          {currentCycleLabel}
          <ChevronDown size={16} />
        </button>
      </header>

      {/* Summary Bar */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 flex justify-between items-center">
        <div>
          <p className="text-sm text-slate-400 mb-1">
            {isOverBudget ? `Over budget — ${currentCycleLabel}` : `Left in your budgets`}
          </p>
          <p className={`text-3xl font-light tracking-tighter ${isOverBudget ? 'text-red-400' : ''}`}>
            {isOverBudget ? '-' : ''}${(Math.abs(isOverBudget ? remainingCents : unallocated) / 100).toFixed(0)}
          </p>
          {!isOverBudget && (
            <p className="text-xs text-slate-400 mt-0.5">across {viewCategories.filter(c => c.remainingCents > 0).length} categories</p>
          )}
        </div>
        <button
          onClick={openAllocate}
          className="bg-white text-slate-900 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-100 transition-colors"
        >
          Plan This Money
        </button>
      </div>

      {/* Category Envelopes */}
      <div className="space-y-6">
        {['Essentials', 'Bills', 'Lifestyle'].map(group => {
          const groupCats = viewCategories.filter(c => c.group === group);
          if (groupCats.length === 0) return null;

          return (
            <div key={group} className="space-y-3">
              <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">{group}</h2>
              {groupCats.map(cat => (
                <div key={cat.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-slate-900">{cat.name}</span>
                    <span className={`font-medium ${cat.remainingCents < 0 ? 'text-red-600' : 'text-slate-900'}`}>
                      {cat.remainingCents < 0 ? '-' : ''}${(Math.abs(cat.remainingCents) / 100).toFixed(2)} {cat.remainingCents < 0 ? 'over' : 'left'}
                    </span>
                  </div>

                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full ${cat.colorKey === 'green' ? 'bg-emerald-500' : cat.colorKey === 'amber' ? 'bg-amber-500' : cat.colorKey === 'red' ? 'bg-red-500' : 'bg-slate-400'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, Math.max(0, (cat.spentCents / cat.budgetedCents) * 100))}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                    />
                  </div>
                  <div className="flex justify-between items-center mt-2 text-xs text-slate-500">
                    <span>${(cat.spentCents / 100).toFixed(2)} spent</span>
                    <span>of ${(cat.budgetedCents / 100).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Time Period / Cycle Bottom Sheet */}
      <AnimatePresence>
        {showCycleSheet && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCycleSheet(false)}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[90]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 z-[100] shadow-2xl border-t border-slate-100 pb-10"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-medium tracking-tight">Time Period</h2>
                <button onClick={() => setShowCycleSheet(false)} className="p-2 rounded-full bg-slate-100 text-slate-600">
                  <X size={20} />
                </button>
              </div>
              <div className="space-y-3">
                {CYCLE_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setBudgetCycleView(opt.id);
                      setShowCycleSheet(false);
                      addToast(`Switched to ${opt.label}`, 'info');
                    }}
                    className={`w-full p-4 rounded-2xl border flex justify-between items-center transition-colors ${cycleType === opt.id
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                  >
                    <div className="text-left">
                      <p className="font-medium text-slate-900">{opt.label}</p>
                      <p className="text-xs text-slate-500">{opt.sub}</p>
                    </div>
                    {cycleType === opt.id && (
                      <div className="w-5 h-5 rounded-full bg-slate-900" />
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Plan This Money (Budget Allocation) Sheet */}
      <AnimatePresence>
        {showAllocateSheet && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAllocateSheet(false)}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[90]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-[100] shadow-2xl border-t border-slate-100"
              style={{ maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
            >
              <div className="p-6 pb-2 flex justify-between items-center border-b border-slate-100">
                <div>
                  <h2 className="text-xl font-medium tracking-tight">Your Lifestyle Budget</h2>
                  <p className="text-sm text-slate-500 mt-0.5">Total planned: ${totalDraft.toFixed(2)}</p>
                </div>
                <button onClick={() => setShowAllocateSheet(false)} className="p-2 rounded-full bg-slate-100 text-slate-600">
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {categories.map(cat => (
                  <div key={cat.id} className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{cat.name}</p>
                      <p className="text-xs text-slate-500">{cat.group}</p>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                      <input
                        type="number"
                        value={draftBudgets[cat.id] ?? ''}
                        onChange={e => setDraftBudgets(prev => ({ ...prev, [cat.id]: parseFloat(e.target.value) || 0 }))}
                        className="w-28 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-7 pr-3 font-medium text-right focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-6 pb-12 pt-4 border-t border-slate-100">
                <button
                  onClick={handleSaveBudgets}
                  className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium hover:bg-slate-800 transition-colors"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
