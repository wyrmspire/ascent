'use client';

import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, CheckCircle2, ChevronRight, Calendar, ShieldCheck, Zap } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { checkMilestones, Milestone } from '@/lib/milestones';
import { MilestoneCard } from '@/components/MilestoneCard';
import { getActiveNudge } from '@/lib/coach/nudges';
import { generateDailyChallenge, needsNewDailyChallenge, generateWeeklyChallenge, needsNewWeeklyChallenge } from '@/lib/challenges';
import { useToast } from '@/components/Toast';
import { AddSpendSheet } from '@/components/AddSpendSheet';
import { TutorialPopup } from '@/components/TutorialPopup';
import { TrendChart } from '@/components/TrendChart';
import { GoalProgressCard } from '@/components/GoalProgressCard';
import { WeeklySummaryCard } from '@/components/WeeklySummaryCard';
import { ChallengeCard } from '@/components/ChallengeCard';
import { CategoryHealthScan } from '@/components/CategoryHealthScan';
import { Haptic } from '@/lib/haptics';
import { Plus, MessageSquare } from 'lucide-react';

function formatCurrency(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

function getDaysUntil(dateString: string): number {
  const now = Date.now();
  const due = new Date(dateString).getTime();
  return Math.ceil((due - now) / 86400000);
}

/** Build a single-sentence Coach translation of the current financial state */
function buildCoachLine(params: {
  cushionDays: number;
  stabilityTargetDays: number;
  cleanStreakDays: number;
  isStabilizing: boolean;
  isTight: boolean;
  billToday: { name: string; amountCents: number } | undefined;
  billSoon: { name: string; amountCents: number; daysUntil: number } | undefined;
  liquidCents: number;
  pendingCount: number;
}): string {
  const { cushionDays, stabilityTargetDays, cleanStreakDays, isStabilizing, isTight, billToday, billSoon, liquidCents, pendingCount } = params;

  if (billToday) {
    const covered = liquidCents >= billToday.amountCents;
    return covered
      ? `${billToday.name} is due today — you've got it covered. Keep it simple.`
      : `${billToday.name} is due today and it's tight. Let's not spend anything extra.`;
  }
  if (billSoon) {
    return `${billSoon.name} is due in ${billSoon.daysUntil} days — ${formatCurrency(billSoon.amountCents)}. You're covered.`;
  }
  if (isStabilizing) {
    return `You went a bit over — no big deal. Essentials only for the next couple of days and you'll be right back.`;
  }
  if (isTight) {
    return `Things are a little snug right now. No big moves today — steady wins this.`;
  }
  if (pendingCount > 0) {
    return `You've got ${pendingCount} purchase${pendingCount > 1 ? 's' : ''} to clear. Takes 30 seconds — let's keep the streak alive.`;
  }
  if (cushionDays >= stabilityTargetDays && cleanStreakDays >= 14) {
    return `${cleanStreakDays} days on track and counting. No bills due today. You're doing great.`;
  }
  if (cushionDays >= stabilityTargetDays) {
    return `You've hit your safety net goal. No bills today — good time to stay the course.`;
  }
  return `No bills due today. Keep building and you'll hit your goal soon.`;
}

export default function HomePage() {
  const {
    phaseState,
    simulateMorningOpen,
    acknowledgeMorningFlight,
    getCushionSnapshot,
    tutorials,
    markTutorialSeen,
    obligations,
    transactions,
    cushionHistory,
    recordDailySnapshot,
    celebratedMilestones,
    markMilestoneCelebrated,
    dismissedAlerts,
    dismissAlert,
    lastOpenDate,
    dismissNudge,
    getTodayChallenge,
    setTodayChallenge,
    acceptChallenge,
    completeChallenge,
    completedChallengesCount,
    expireChallenges,
    approveTransaction,
  } = useAppStore();
  const { addToast } = useToast();

  const snapshot = getCushionSnapshot();
  const [mounted, setMounted] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [activeMilestone, setActiveMilestone] = useState<Milestone | null>(null);
  const [showMorningCheckin, setShowMorningCheckin] = useState(false);
  const [showAddSpend, setShowAddSpend] = useState(false);
  const [showRulesSheet, setShowRulesSheet] = useState(false);

  // Triage queue
  const pendingTransactions = transactions.filter(t => t.status === 'needs_review');
  const pendingCount = pendingTransactions.length;

  const handleClearOneItem = useCallback(() => {
    const next = pendingTransactions[0];
    if (next) {
      Haptic.LightTick();
      approveTransaction(next.id);
      const remaining = pendingCount - 1;
      if (remaining === 0) {
        addToast('All caught up ✓', 'success');
      } else {
        addToast(`${next.merchantName} cleared ✓`, 'success');
      }
    }
  }, [pendingTransactions, pendingCount, approveTransaction, addToast]);

  const handleClearAll = useCallback(() => {
    Haptic.LightTick();
    pendingTransactions.forEach(t => approveTransaction(t.id));
    addToast('All caught up ✓', 'success');
  }, [pendingTransactions, approveTransaction, addToast]);

  useEffect(() => {
    setMounted(true);
    if (!tutorials.homeCushion) {
      const timer = setTimeout(() => setShowTutorial(true), 800);
      return () => clearTimeout(timer);
    }
  }, [tutorials.homeCushion]);

  // Record daily snapshot, detect new day, generate challenge
  useEffect(() => {
    if (mounted) {
      const today = new Date().toISOString().split('T')[0];
      if (lastOpenDate && lastOpenDate !== today) {
        setShowMorningCheckin(true);
      }
      recordDailySnapshot();
      expireChallenges();

      const fullState = useAppStore.getState();
      if (needsNewDailyChallenge(fullState)) {
        setTodayChallenge(generateDailyChallenge(fullState));
      }
      const freshState = useAppStore.getState();
      if (needsNewWeeklyChallenge(freshState)) {
        freshState.setTodayChallenge(generateWeeklyChallenge(freshState));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  // Milestone detection
  useEffect(() => {
    if (!mounted) return;
    const triggered = checkMilestones({
      cleanStreakDays: phaseState.cleanStreakDays,
      cushionDays: snapshot.cushionDays,
      stabilityTargetDays: phaseState.stabilityTargetDays,
      pendingTransactionsCount: pendingCount,
      celebratedMilestones,
    });
    if (triggered.length > 0 && !activeMilestone) {
      setActiveMilestone(triggered[0]);
    }
  }, [mounted, phaseState, snapshot.cushionDays, transactions, celebratedMilestones, activeMilestone, pendingCount]);

  const handleDismissMilestone = useCallback(() => {
    if (activeMilestone) {
      markMilestoneCelebrated(activeMilestone.id);
      setActiveMilestone(null);
    }
  }, [activeMilestone, markMilestoneCelebrated]);

  const todayChallenge = getTodayChallenge();

  const handleAcceptChallenge = useCallback(() => {
    if (todayChallenge) {
      acceptChallenge(todayChallenge.id);
      addToast('Challenge accepted — you got this', 'info');
    }
  }, [todayChallenge, acceptChallenge, addToast]);

  const handleCompleteChallenge = useCallback(() => {
    if (todayChallenge) {
      completeChallenge(todayChallenge.id);
      const count = completedChallengesCount + 1;
      if (count % 3 === 0) {
        addToast(`🔥 ${count} challenges done! You're on a roll.`, 'success');
      } else {
        addToast('Nice work — challenge done ✓', 'success');
      }
    }
  }, [todayChallenge, completeChallenge, completedChallengesCount, addToast]);

  if (!mounted) return null;

  // ─── Morning Check-In (full-screen) ──────────────────────────────────────
  if (showMorningCheckin || simulateMorningOpen) {
    const billToday = obligations.find(o => getDaysUntil(o.nextDueDate) <= 1);
    const billSoon = obligations.find(o => { const d = getDaysUntil(o.nextDueDate); return d > 1 && d <= 3; });
    const isTight = snapshot.cushionDays < 5;
    const isRecovering = phaseState.isStabilizing;
    const streak = phaseState.cleanStreakDays;

    let microMessage: string;
    if (billToday) {
      const covered = snapshot.liquidCents >= billToday.amountCents;
      microMessage = covered
        ? `${billToday.name} is due today — ${formatCurrency(billToday.amountCents)}. You're covered.`
        : `${billToday.name} is due today — ${formatCurrency(billToday.amountCents)}. It's a little tight.`;
    } else if (billSoon) {
      microMessage = `${billSoon.name} is due in ${getDaysUntil(billSoon.nextDueDate)} days — ${formatCurrency(billSoon.amountCents)}. You've got it covered.`;
    } else if (isRecovering) {
      microMessage = `Day ${streak} of recovery. Keep it simple today — essentials only.`;
    } else if (isTight) {
      microMessage = `Things are a little tight. No big moves today — let's just keep it steady.`;
    } else if (streak >= 7) {
      microMessage = `${streak} days on track. No bills today. You're cruising.`;
    } else {
      microMessage = `No bills due today. Good time to keep building.`;
    }

    return (
      <div className="flex flex-col items-center justify-center h-full p-6 bg-slate-900 text-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-sm w-full"
        >
          <p className="text-slate-400 text-sm uppercase tracking-widest mb-2">Good morning</p>
          <h1 className="text-7xl font-light tracking-tighter mb-1">{snapshot.cushionDays.toFixed(1)}</h1>
          <p className="text-slate-400 text-sm mb-6">days of safety net</p>
          <div className="bg-slate-800 rounded-2xl p-4 mb-8 text-left">
            <p className="text-sm text-slate-300 leading-relaxed">{microMessage}</p>
            {streak > 0 && (
              <p className="text-xs text-slate-500 mt-2">{streak} day{streak !== 1 ? 's' : ''} on track 🔥</p>
            )}
          </div>
          <button
            onClick={() => { acknowledgeMorningFlight(); setShowMorningCheckin(false); }}
            className="w-full py-4 bg-white text-slate-900 rounded-2xl font-medium tracking-wide hover:bg-slate-100 transition-colors"
          >
            Got it — let&apos;s go
          </button>
        </motion.div>
      </div>
    );
  }

  // ─── Derived state ────────────────────────────────────────────────────────
  const isStable = snapshot.cushionDays >= phaseState.stabilityTargetDays;
  const isStabilizing = phaseState.isStabilizing;
  const isTight = snapshot.cushionDays < 5;

  const nextBill = obligations
    .map(o => ({ ...o, daysUntil: getDaysUntil(o.nextDueDate) }))
    .filter(o => o.daysUntil >= 0 && o.daysUntil <= 7)
    .sort((a, b) => a.daysUntil - b.daysUntil)[0];

  const billToday = obligations.find(o => getDaysUntil(o.nextDueDate) <= 1);
  const billSoon = nextBill && nextBill.daysUntil > 1 ? { ...nextBill } : undefined;

  // The coach translation sentence
  const coachLine = buildCoachLine({
    cushionDays: snapshot.cushionDays,
    stabilityTargetDays: phaseState.stabilityTargetDays,
    cleanStreakDays: phaseState.cleanStreakDays,
    isStabilizing,
    isTight,
    billToday,
    billSoon: billSoon ? { name: billSoon.name, amountCents: billSoon.amountCents, daysUntil: billSoon.daysUntil } : undefined,
    liquidCents: snapshot.liquidCents,
    pendingCount,
  });

  // Status-aware colors
  const theme = isStabilizing
    ? { bg: 'bg-indigo-50', border: 'border-indigo-100', text: 'text-indigo-900', sub: 'text-indigo-500', badge: 'bg-indigo-100 text-indigo-700', btn: 'bg-indigo-900 hover:bg-indigo-800', pulse: 'bg-indigo-200/40' }
    : isStable
      ? { bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-slate-900', sub: 'text-emerald-600', badge: 'bg-emerald-100 text-emerald-700', btn: 'bg-slate-900 hover:bg-slate-800', pulse: 'bg-emerald-200/40' }
      : isTight
        ? { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-900', sub: 'text-amber-600', badge: 'bg-amber-100 text-amber-700', btn: 'bg-amber-900 hover:bg-amber-800', pulse: 'bg-amber-200/30' }
        : { bg: 'bg-slate-50', border: 'border-slate-100', text: 'text-slate-900', sub: 'text-slate-500', badge: 'bg-slate-100 text-slate-700', btn: 'bg-slate-900 hover:bg-slate-800', pulse: 'bg-slate-200/40' };

  return (
    <div className="min-h-screen flex flex-col">

      {/* ─── HERO: The Heartbeat ──────────────────────────────────────────── */}
      <motion.div
        className={`relative overflow-hidden ${theme.bg} px-6 pt-12 pb-8 flex flex-col items-center text-center`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {/* Breathing pulse ring (only when stable) */}
        {isStable && !isStabilizing && (
          <motion.div
            className={`absolute inset-0 ${theme.pulse}`}
            animate={{ opacity: [0.2, 0.55, 0.2], scale: [1, 1.04, 1] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Header row */}
        <div className="relative z-10 w-full flex justify-between items-center mb-8 max-w-sm">
          <span className="text-base font-semibold tracking-tight text-slate-700">AscentControl</span>
          <Link
            href="/settings"
            className="w-8 h-8 rounded-full bg-white/80 border border-slate-200 flex items-center justify-center text-xs font-medium hover:bg-white transition-colors text-slate-600"
          >
            AC
          </Link>
        </div>

        {/* The giant number */}
        <div className="relative z-10 mb-2">
          <motion.div
            key={Math.round(snapshot.cushionDays * 10)}
            initial={{ opacity: 0.6, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className={`text-[88px] leading-none font-light tracking-tighter ${theme.text}`}
          >
            {snapshot.cushionDays.toFixed(1)}
          </motion.div>
          <p className={`text-sm font-medium uppercase tracking-widest mt-1 ${theme.sub}`}>
            days of safety net
          </p>
        </div>

        {/* Status badge */}
        <span className={`relative z-10 text-xs font-semibold px-3 py-1 rounded-full mt-3 mb-5 ${theme.badge}`}>
          {isStabilizing ? 'Recovery Mode' : isStable ? 'You\'re on track' : isTight ? 'A little tight' : 'Building'}
        </span>

        {/* Coach translation */}
        <motion.p
          key={coachLine}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`relative z-10 text-sm leading-relaxed max-w-xs ${theme.sub}`}
        >
          {coachLine}
        </motion.p>
      </motion.div>

      {/* ─── DYNAMIC ACTION STACK ─────────────────────────────────────────── */}
      <div className="flex-1 px-5 pt-5 pb-28 space-y-4">

        {/* Milestone celebration */}
        <AnimatePresence>
          {activeMilestone && (
            <MilestoneCard milestone={activeMilestone} onDismiss={handleDismissMilestone} />
          )}
        </AnimatePresence>

        {/* ── PRIMARY ACTION (progressive disclosure) ── */}
        {pendingCount > 0 ? (
          /* If there's a triage queue — this is the ONE thing */
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-0.5">New Spending</p>
                <p className="text-lg font-medium text-slate-900">
                  {pendingCount} purchase{pendingCount > 1 ? 's' : ''} to clear
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center">
                <span className="text-xl font-bold text-red-500">{pendingCount}</span>
              </div>
            </div>

            {/* Preview of first pending item */}
            {pendingTransactions[0] && (
              <div className="bg-slate-50 rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900">{pendingTransactions[0].merchantName}</p>
                  <p className="text-xs text-slate-500">{formatCurrency(Math.abs(pendingTransactions[0].amountCents))}</p>
                </div>
                <button
                  onClick={handleClearOneItem}
                  className="flex items-center gap-1.5 bg-slate-900 text-white text-xs font-medium px-3 py-2 rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <CheckCircle2 size={13} />
                  Clear
                </button>
              </div>
            )}

            {pendingCount > 1 && (
              <button
                onClick={handleClearAll}
                className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors py-1"
              >
                Clear all {pendingCount} at once →
              </button>
            )}
          </motion.div>
        ) : todayChallenge ? (
          /* Queue is empty — show today's challenge as the primary focus */
          <ChallengeCard
            challenge={todayChallenge}
            onAccept={handleAcceptChallenge}
            onComplete={handleCompleteChallenge}
          />
        ) : (
          /* Fallback: stable empty state */
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-50 border border-emerald-100 rounded-3xl p-5 flex items-center gap-4"
          >
            <div className="w-10 h-10 bg-emerald-100 rounded-2xl flex items-center justify-center shrink-0">
              <ShieldCheck size={18} className="text-emerald-600" />
            </div>
            <div>
              <p className="font-medium text-emerald-900 text-sm">All clear ✓</p>
              <p className="text-xs text-emerald-700 mt-0.5">No pending items. You&apos;re in great shape.</p>
            </div>
          </motion.div>
        )}

        {/* Quick actions row */}
        <div className="flex gap-3">
          <button
            onClick={() => { Haptic.LightTick(); setShowAddSpend(true); }}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white py-3.5 rounded-2xl text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            <Plus size={15} />
            Log a Purchase
          </button>
          <Link
            href="/impact"
            className="flex-1 flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-900 py-3.5 rounded-2xl text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <Zap size={15} className="text-amber-500" />
            Reality Check
          </Link>
        </div>

        {/* ── THE DIGITAL PARAMEDIC ─────────────────────────────────────── */}
        <AnimatePresence>
          {isStabilizing && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-indigo-50 border border-indigo-200 rounded-3xl p-5 space-y-3"
            >
              <p className="text-sm font-medium text-indigo-900">Looks like you had a big weekend.</p>
              <p className="text-xs text-indigo-700 leading-relaxed">
                It happens to literally everyone. You dropped to {snapshot.cushionDays.toFixed(1)} days.
                We can fix this.
              </p>
              <p className="text-xs text-indigo-600 leading-relaxed font-medium">
                If you stick to &quot;Essentials Only&quot; for the next 48 hours, you&apos;ll earn back a full day. You in?
              </p>
              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => { Haptic.LightTick(); setShowRulesSheet(true); addToast('You got this. Essentials only for 48 hours.', 'info'); }}
                  className="flex-1 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
                >
                  I&apos;m in.
                </button>
                <button
                  onClick={() => setShowRulesSheet(true)}
                  className="flex-1 py-3 rounded-xl bg-indigo-100 text-indigo-700 text-sm font-medium hover:bg-indigo-200 transition-colors"
                >
                  What counts as essentials?
                </button>
              </div>
            </motion.div>
          )}
          {!isStabilizing && !isStable && !dismissedAlerts && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex items-start justify-between gap-3"
            >
              <p className="text-sm text-indigo-900 leading-relaxed flex-1">
                Things are a little snug. Nothing to panic about — let&apos;s just stay aware.
              </p>
              <div className="flex gap-3 shrink-0 mt-0.5">
                <Link href="/spend" className="text-xs font-semibold text-indigo-700 hover:text-indigo-900">Review</Link>
                <button onClick={dismissAlert} className="text-xs font-medium text-indigo-400 hover:text-indigo-700">Later</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Next bill — no red, calming tones */}
        {nextBill && (
          <Link href="/bills">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl p-4 border flex items-center gap-4 cursor-pointer hover:shadow-md transition-shadow ${nextBill.daysUntil <= 1 ? 'bg-indigo-50 border-indigo-200' :
                nextBill.daysUntil <= 3 ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200'
                }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${nextBill.daysUntil <= 1 ? 'bg-indigo-100 text-indigo-600' :
                nextBill.daysUntil <= 3 ? 'bg-slate-200 text-slate-600' : 'bg-slate-100 text-slate-600'
                }`}>
                <Calendar size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-0.5">Next Bill</p>
                <p className="font-medium text-slate-900 text-sm truncate">{nextBill.name} — {formatCurrency(nextBill.amountCents)}</p>
                <p className="text-xs text-slate-500">
                  {nextBill.daysUntil === 0 ? 'Due today' : nextBill.daysUntil === 1 ? 'Due tomorrow' : `Due in ${nextBill.daysUntil} days`}
                </p>
              </div>
              <ChevronRight size={16} className="text-slate-400 shrink-0" />
            </motion.div>
          </Link>
        )}

        {/* ── Weekly summary (once per week, non-intrusive) */}
        <WeeklySummaryCard />

        {/* ── Below-the-fold: trend + goal (only when queue is clear) */}
        {pendingCount === 0 && (
          <>
            <TrendChart history={cushionHistory} targetDays={phaseState.stabilityTargetDays} />
            <GoalProgressCard />
            <CategoryHealthScan />
            {/* Progress meta card */}
            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">Your Progress</h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-600">Days on track</span>
                  <span className="font-medium">{phaseState.cleanStreakDays} Days</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-600">Budget planned</span>
                  {phaseState.allocationComplete
                    ? <CheckCircle2 className="text-emerald-500" size={18} />
                    : <div className="w-4 h-4 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
                  }
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-600">Goal ({phaseState.stabilityTargetDays} days)</span>
                  {isStable
                    ? <CheckCircle2 className="text-emerald-500" size={18} />
                    : <span className="text-sm font-medium text-slate-400">{snapshot.cushionDays.toFixed(1)} / {phaseState.stabilityTargetDays}</span>
                  }
                </div>
              </div>
            </div>
          </>
        )}

        {/* Quick coach link — always visible at bottom */}
        <Link
          href="/coach"
          className="flex items-center justify-center gap-2 bg-slate-50 border border-slate-200 text-slate-600 py-3.5 rounded-2xl text-sm font-medium hover:bg-white transition-colors w-full"
        >
          <MessageSquare size={15} />
          Ask your coach a question
          <ArrowRight size={13} className="text-slate-400" />
        </Link>
      </div>

      {/* ─── Essentials Guide Sheet ───────────────────────────────────────── */}
      <AnimatePresence>
        {showRulesSheet && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRulesSheet(false)}
              className="fixed inset-0 bg-black/40 z-[90]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 z-[100] shadow-2xl pb-12"
            >
              <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-6" />
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-500 mb-2">Recovery Mode</p>
              <h2 className="text-xl font-medium tracking-tight mb-6">Here&apos;s what helps right now</h2>
              <div className="space-y-4">
                {[
                  { icon: '🛒', title: 'Essentials only', body: 'Grocery store, gas, utilities. Skip everything else for the next couple of days.' },
                  { icon: '🍽️', title: 'Skip dining out', body: 'Restaurants and takeout are the fastest drain. Cook something instead.' },
                  { icon: '📵', title: 'No online shopping', body: 'Close those tabs. Even a small purchase chips away at your recovery.' },
                  { icon: '⏱️', title: 'Check back in 48 hours', body: "You don't need to solve everything today. Small wins get you back on track." },
                ].map(rule => (
                  <div key={rule.icon} className="flex gap-4 items-start">
                    <span className="text-2xl shrink-0 mt-0.5">{rule.icon}</span>
                    <div>
                      <p className="font-medium text-slate-900 text-sm">{rule.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{rule.body}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setShowRulesSheet(false)}
                className="w-full mt-8 py-4 bg-slate-900 text-white rounded-2xl font-medium hover:bg-slate-800 transition-colors"
              >
                Got it
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <TutorialPopup
        isOpen={showTutorial}
        title="Your Safety Net"
        description="This is your Cushion. It's not a budget, it's a measure of time. It tells you exactly how many days you can survive if your income stopped today. Watch this number grow as you build your safety net."
        onClose={() => { setShowTutorial(false); markTutorialSeen('homeCushion'); }}
        onDoNotShowAgain={() => { setShowTutorial(false); markTutorialSeen('homeCushion'); }}
      />

      <AddSpendSheet isOpen={showAddSpend} onClose={() => setShowAddSpend(false)} />
    </div>
  );
}
