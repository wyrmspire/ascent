'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { Home, CreditCard, Zap, MessageSquare, X, Sun, PieChart } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'motion/react';
import { useRouter, usePathname } from 'next/navigation';
import { ToastContainer } from '@/components/Toast';

function NavItem({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  const pathname = usePathname();
  const isActive = pathname === href;
  return (
    <Link href={href} className={`flex flex-col items-center gap-1 transition-colors ${isActive ? 'text-slate-900' : 'text-slate-400 hover:text-slate-700'}`}>
      {icon}
      <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
    </Link>
  );
}

function getMorningMicroMessage(
  cushionDays: number,
  stabilityTargetDays: number,
  isStabilizing: boolean,
  cleanStreakDays: number,
  upcomingBills: { name: string; daysUntilDue: number }[]
): string {
  if (isStabilizing) {
    return `Day ${cleanStreakDays + 1} of recovery. Keep it simple today.`;
  }
  const billDueToday = upcomingBills.find(b => b.daysUntilDue <= 0);
  if (billDueToday) {
    return `${billDueToday.name} is due today. You've got it covered.`;
  }
  const billDueTomorrow = upcomingBills.find(b => b.daysUntilDue === 1);
  if (billDueTomorrow) {
    return `${billDueTomorrow.name} is due tomorrow. You're all set.`;
  }
  if (cushionDays >= stabilityTargetDays) {
    return "No surprises today. You're cruising.";
  }
  if (cushionDays < stabilityTargetDays * 0.5) {
    return "Let's keep spending tight today — every dollar helps.";
  }
  return 'Making progress. Keep showing up.';
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const {
    mockClipboardValue,
    setMockClipboardValue,
    getCushionSnapshot,
    simulateMorningOpen,
    acknowledgeMorningFlight,
    recordDailySnapshot,
    lastOpenDate,
    phaseState,
    obligations,
    hasCompletedOnboarding,
  } = useAppStore();
  const [showQuickImpact, setShowQuickImpact] = useState(false);
  const [showMorning, setShowMorning] = useState(false);
  const router = useRouter();

  // New-day check-in detection
  useEffect(() => {
    if (!hasCompletedOnboarding) return;
    const today = new Date().toISOString().split('T')[0];
    if (lastOpenDate !== today) {
      setShowMorning(true);
      recordDailySnapshot();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasCompletedOnboarding]);

  // Sandbox toggle from Settings
  useEffect(() => {
    if (simulateMorningOpen) setShowMorning(true);
  }, [simulateMorningOpen]);

  useEffect(() => {
    if (mockClipboardValue !== null) {
      setShowQuickImpact(true);
    }
  }, [mockClipboardValue]);

  const handleDismissMorning = () => {
    setShowMorning(false);
    acknowledgeMorningFlight();
  };

  const handleClose = () => {
    setShowQuickImpact(false);
    setMockClipboardValue(null);
  };

  const handleOpenImpact = () => {
    handleClose();
    router.push('/impact');
  };

  const snapshot = getCushionSnapshot();
  let newCushionDays = snapshot.cushionDays;
  let daysLost = 0;

  if (mockClipboardValue) {
    const newNetCushion = snapshot.netCushionCents - (mockClipboardValue * 100);
    newCushionDays = Math.max(0, newNetCushion / snapshot.dailyBurnCents);
    daysLost = snapshot.cushionDays - newCushionDays;
  }

  const now = Date.now();
  const upcomingBillsForMsg = obligations
    .map(o => ({
      name: o.name,
      daysUntilDue: Math.ceil((new Date(o.nextDueDate).getTime() - now) / 86400000),
    }))
    .filter(b => b.daysUntilDue <= 2)
    .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

  const microMessage = getMorningMicroMessage(
    snapshot.cushionDays,
    phaseState.stabilityTargetDays,
    phaseState.isStabilizing,
    phaseState.cleanStreakDays,
    upcomingBillsForMsg
  );

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900">
      <main className="flex-1 overflow-y-auto pb-28">
        {children}
      </main>

      {/* ── Bottom Nav ─────────────────────────────────────────────────── */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t border-slate-200 z-50">
        <div className="flex items-center justify-around px-4 py-2">
          <NavItem href="/home" icon={<Home size={22} />} label="Home" />
          <NavItem href="/spend" icon={<CreditCard size={22} />} label="Spend" />

          {/* Centre action — Impact / Reality Check */}
          <Link
            href="/impact"
            className="flex flex-col items-center -mt-5"
          >
            <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center shadow-lg shadow-slate-900/20 hover:bg-slate-800 active:scale-95 transition-all">
              <Zap size={26} className="text-white" fill="white" />
            </div>
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 mt-1">Check</span>
          </Link>

          <NavItem href="/coach" icon={<MessageSquare size={22} />} label="Coach" />

          {/* Budget — demoted to small icon, still accessible */}
          <NavItem href="/budget" icon={<PieChart size={22} />} label="Budget" />
        </div>
      </nav>

      <ToastContainer />

      {/* Morning Check-In Overlay */}
      <AnimatePresence>
        {showMorning && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[90]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 z-[100] shadow-2xl border-t border-slate-100 pb-16"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-100 rounded-2xl flex items-center justify-center">
                    <Sun size={20} className="text-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Good morning</p>
                    <h2 className="text-lg font-semibold tracking-tight text-slate-900">Here&apos;s where you stand</h2>
                  </div>
                </div>
                <button onClick={handleDismissMorning} className="p-2 -mr-2 rounded-full text-slate-400 hover:bg-slate-100">
                  <X size={20} />
                </button>
              </div>

              <div className="bg-slate-50 rounded-2xl p-5 mb-4 text-center">
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Safety Net</p>
                <p className="text-5xl font-light tracking-tighter text-slate-900">
                  {snapshot.cushionDays.toFixed(1)}
                  <span className="text-xl text-slate-400 ml-1">days</span>
                </p>
              </div>

              <p className="text-sm text-slate-600 text-center mb-6 px-2">{microMessage}</p>

              <button
                onClick={handleDismissMorning}
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium hover:bg-slate-800 transition-colors"
              >
                Got it
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Quick Impact Bottom Sheet */}
      <AnimatePresence>
        {showQuickImpact && mockClipboardValue && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[90]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 z-[100] shadow-2xl border-t border-slate-100 pb-16"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-lg font-medium tracking-tight">Spotted a price</h2>
                  <p className="text-sm text-slate-500">Thinking about spending ${mockClipboardValue}?</p>
                </div>
                <button onClick={handleClose} className="p-2 -mr-2 rounded-full text-slate-400 hover:bg-slate-100">
                  <X size={20} />
                </button>
              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-6">
                <p className="text-amber-900 font-medium">That would cost you {daysLost.toFixed(1)} days of safety net.</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-slate-500 line-through">{snapshot.cushionDays.toFixed(1)}</span>
                  <span className="text-slate-400">→</span>
                  <span className="text-xl font-medium text-amber-700">{newCushionDays.toFixed(1)} Days</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleClose}
                  className="flex-1 bg-slate-100 text-slate-900 py-3 rounded-xl text-center font-medium text-sm hover:bg-slate-200 transition-colors"
                >
                  Dismiss
                </button>
                <button
                  onClick={handleOpenImpact}
                  className="flex-1 bg-slate-900 text-white py-3 rounded-xl text-center font-medium text-sm hover:bg-slate-800 transition-colors"
                >
                  See the full picture
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
