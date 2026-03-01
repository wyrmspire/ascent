'use client';

import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ChevronRight, RefreshCw, Zap, Clock, ShieldAlert, Target, MessageSquare, User, Trash2, Code2 } from 'lucide-react';
import type { GoalType } from '@/lib/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/Toast';
import { useState } from 'react';

const ALL_SCENARIOS = [
  { id: 'tight-margin', label: 'Tight Margin — paycheck to paycheck' },
  { id: 'stabilizing', label: 'Stabilizing — making progress' },
  { id: 'high-income', label: 'High Income, Lifestyle Creep' },
  { id: 'rebuilt', label: 'Rebuilt — victory state' },
  { id: 'car-temptation', label: 'Big purchase temptation' },
  { id: 'new-grad', label: 'New Grad — just starting out' },
  { id: 'freelancer', label: 'Freelancer — variable income' },
  { id: 'high-income-v2', label: 'Lifestyle inflation' },
  { id: 'debt-recovery', label: 'Climbing out of debt' },
  { id: 'single-parent', label: 'Single Parent — lots going on' },
];

const TARGET_OPTIONS = [
  { days: 7, label: 'Starter', sub: 'Good starting point' },
  { days: 14, label: 'Recommended', sub: 'Two weeks of breathing room' },
  { days: 20, label: 'Comfortable', sub: 'Good cushion for unexpected costs' },
  { days: 30, label: 'Stretch Goal', sub: 'A full month of security' },
];

export default function SettingsPage() {
  const { addToast } = useToast();
  const router = useRouter();
  const {
    loadScenario,
    resetScenario,
    latencyMs,
    setLatency,
    simulateMorningOpen,
    toggleMorningOpen,
    resetTutorials,
    setMockClipboardValue,
    phaseState,
    setStabilityTarget,
    coachMemory,
    setTone,
    hasCompletedOnboarding,
    profile,
    getActiveGoal,
    getGoalProgressPercent,
    addGoal,
    goals,
  } = useAppStore();

  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Sandbox mode: ?sandbox=true in URL
  const isSandbox = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('sandbox') === 'true'
    : false;

  const handleRetakeCheckin = () => {
    // Reset onboarding state so the interview runs fresh
    resetScenario();
    // Navigate to onboarding (hasCompletedOnboarding will be false after store reset)
    try { localStorage.removeItem('ascent-store'); } catch { /* ignore */ }
    addToast('Starting over — see you in a sec!', 'info');
    setTimeout(() => window.location.href = '/onboarding', 600);
  };

  const handleClearData = () => {
    if (showClearConfirm) {
      resetScenario();
      // Clear all persisted data completely
      try {
        localStorage.removeItem('ascent-store');
        localStorage.removeItem('ascent-coach-messages');
      } catch { /* ignore */ }
      addToast('All data cleared. Starting fresh...', 'info');
      setTimeout(() => window.location.href = '/onboarding', 1000);
    } else {
      setShowClearConfirm(true);
      setTimeout(() => setShowClearConfirm(false), 4000);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center gap-4 p-6 bg-white border-b border-slate-100 shadow-sm z-10">
        <Link href="/home" className="p-2 -ml-2 rounded-full hover:bg-slate-100 text-slate-600">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-xl font-medium tracking-tight">Settings</h1>
        {isSandbox && (
          <span className="ml-auto text-[10px] font-medium uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-1 rounded-full flex items-center gap-1">
            <Code2 size={10} /> Dev Mode
          </span>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">

        {/* Section: Your Goal */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Target size={14} className="text-slate-500" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Your Goal</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-700 mb-3">Safety net target</p>
              <div className="grid grid-cols-2 gap-2">
                {TARGET_OPTIONS.map(({ days, label }) => (
                  <button
                    key={days}
                    onClick={() => {
                      setStabilityTarget(days);
                      addToast(`Goal: ${days}-day safety net`, 'success');
                    }}
                    className={`py-2.5 px-3 rounded-xl text-sm font-medium transition-colors text-left ${phaseState.stabilityTargetDays === days
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    {days} days
                    <span className={`block text-xs mt-0.5 ${phaseState.stabilityTargetDays === days ? 'text-slate-300' : 'text-slate-400'}`}>
                      {label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section: Your Coach */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare size={14} className="text-slate-500" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Your Coach</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
            <div className="p-4">
              <p className="text-sm font-medium text-slate-700 mb-3">Tone</p>
              <div className="flex gap-2">
                {(['Gentle', 'Direct', 'No BS'] as const).map(tone => (
                  <button
                    key={tone}
                    onClick={() => {
                      setTone(tone);
                      addToast(`Coach tone: ${tone}`, 'info');
                    }}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${coachMemory.tone === tone ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={handleRetakeCheckin}
              className="w-full flex justify-between items-center p-4 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <span>Retake the check-in</span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          </div>
        </section>

        {/* Section: Profile */}
        {profile && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <User size={14} className="text-slate-500" />
              <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Profile</h2>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p className="text-sm font-medium text-slate-900">{profile.name}</p>
              <p className="text-xs text-slate-500 mt-1">Scenario: {profile.scenarioId}</p>
            </div>
          </section>
        )}

        {/* Section: Your Goal */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Target size={14} className="text-slate-500" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Your Goal</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {(() => {
              const activeGoal = getActiveGoal();
              const percent = getGoalProgressPercent();
              if (activeGoal) {
                return (
                  <div>
                    <div className="p-4 border-b border-slate-100">
                      <p className="text-xs text-slate-500 mb-1">Active goal</p>
                      <p className="text-sm font-semibold text-slate-900 mb-2">{activeGoal.title}</p>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1">
                        <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${percent}%` }} />
                      </div>
                      <p className="text-xs text-slate-400">{percent}% complete</p>
                    </div>
                    <div className="p-3">
                      <p className="text-xs text-slate-400 mb-2 px-1">Switch goal</p>
                      <div className="space-y-1">
                        {([
                          { type: 'safety-net-days' as GoalType, title: 'Build a 14-day safety net', targetValue: 14 },
                          { type: 'spending-cut' as GoalType, title: 'Spend $100 less on extras', targetValue: 100 },
                          { type: 'triage-consistency' as GoalType, title: 'Clear new spending every day', targetValue: 7 },
                        ]).filter(g => g.type !== activeGoal.type).map(g => (
                          <button
                            key={g.type}
                            onClick={() => {
                              addGoal({ type: g.type, title: g.title, description: '', cadence: 'monthly', status: 'active', targetValue: g.targetValue, currentValue: 0 });
                              addToast(`Switched to: ${g.title}`, 'success');
                            }}
                            className="w-full text-left p-3 rounded-xl hover:bg-slate-50 text-sm text-slate-700 transition-colors"
                          >
                            {g.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <div className="p-4 space-y-2">
                  <p className="text-sm text-slate-500 mb-3">No active goal. Pick one:</p>
                  {([
                    { type: 'safety-net-days' as GoalType, title: 'Build a 14-day safety net', targetValue: 14 },
                    { type: 'spending-cut' as GoalType, title: 'Spend $100 less on extras this month', targetValue: 100 },
                    { type: 'triage-consistency' as GoalType, title: 'Clear spending every day', targetValue: 7 },
                  ]).map(g => (
                    <button
                      key={g.type}
                      onClick={() => {
                        addGoal({ type: g.type, title: g.title, description: '', cadence: 'monthly', status: 'active', targetValue: g.targetValue, currentValue: 0 });
                        addToast(`Goal set: ${g.title}`, 'success');
                      }}
                      className="w-full text-left p-3 rounded-xl border border-slate-200 text-sm text-slate-700 font-medium hover:border-indigo-300 transition-colors"
                    >
                      {g.title}
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>
        </section>

        {/* Section: App */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Zap size={14} className="text-slate-500" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">App</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
            <div className="flex justify-between items-center p-4">
              <span className="text-sm font-medium text-slate-700">Morning check-in</span>
              <button
                onClick={toggleMorningOpen}
                className={`w-12 h-6 rounded-full transition-colors relative ${simulateMorningOpen ? 'bg-emerald-500' : 'bg-slate-300'}`}
              >
                <motion.div
                  className="w-4 h-4 bg-white rounded-full absolute top-1"
                  animate={{ left: simulateMorningOpen ? '26px' : '4px' }}
                />
              </button>
            </div>
            <button
              onClick={() => { resetTutorials(); addToast('Tutorials reset ✓', 'info'); }}
              className="w-full flex justify-between items-center p-4 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <span>Reset tooltips</span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          </div>
        </section>

        {/* Section: Data */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Trash2 size={14} className="text-slate-500" />
            <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Data</h2>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <button
              onClick={handleClearData}
              className={`w-full flex justify-between items-center p-4 text-sm font-medium transition-colors ${showClearConfirm ? 'bg-red-50 text-red-700' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              <span>{showClearConfirm ? 'Tap again to confirm — this clears everything' : 'Clear all data'}</span>
              <ChevronRight size={16} className={showClearConfirm ? 'text-red-400' : 'text-slate-400'} />
            </button>
          </div>
          <p className="text-[10px] text-slate-400 mt-2 ml-1">AscentControl v0.1.0</p>
        </section>

        {/* ──── SANDBOX SECTION (only visible at /settings?sandbox=true) ──── */}
        <AnimatePresence>
          {isSandbox && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-8 border-t-2 border-dashed border-indigo-200 pt-8"
            >
              <p className="text-xs text-indigo-500 font-medium uppercase tracking-wider flex items-center gap-2">
                <Code2 size={12} /> Developer / Sandbox Controls
              </p>

              {/* Scenario Loader */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <RefreshCw size={14} className="text-slate-500" />
                  <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Load a Scenario</h2>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {ALL_SCENARIOS.map(({ id, label }) => (
                    <button
                      key={id}
                      onClick={() => { loadScenario(id); addToast(`Loaded: ${label}`, 'success'); }}
                      className="bg-white border border-slate-200 text-slate-700 py-3 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors text-left px-4"
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    onClick={() => { resetScenario(); addToast('Scenario reset', 'info'); }}
                    className="bg-red-50 border border-red-200 text-red-700 py-3 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors text-left px-4 mt-2"
                  >
                    Reset to Default
                  </button>
                </div>
              </section>

              {/* Simulated Delay */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Clock size={14} className="text-slate-500" />
                  <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Simulated Delay</h2>
                </div>
                <div className="flex gap-2">
                  {[0, 250, 800].map(ms => (
                    <button
                      key={ms}
                      onClick={() => setLatency(ms as 0 | 250 | 800)}
                      className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${latencyMs === ms ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                    >
                      {ms}ms
                    </button>
                  ))}
                </div>
              </section>

              {/* Debug Actions */}
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={14} className="text-slate-500" />
                  <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Debug Actions</h2>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => { setMockClipboardValue(149); addToast('Clipboard: $149 detected', 'info'); }}
                    className="bg-white border border-slate-200 text-slate-700 py-3 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors text-left px-4"
                  >
                    Simulate Clipboard ($149)
                  </button>
                  <button
                    onClick={() => {
                      const state = useAppStore.getState();
                      const category = state.categories.find(c => c.group === 'Lifestyle') || state.categories[0];
                      const account = state.accounts.find(a => a.type === 'checking') || state.accounts[0];
                      if (category && account) {
                        const overspendAmount = category.remainingCents + 5000;
                        state.addTransaction({ dateTime: new Date().toISOString(), amountCents: -overspendAmount, merchantName: 'Impulse Buy Inc.', categoryId: category.id, accountId: account.id, status: 'cleared' });
                        addToast(`Injected overspend in ${category.name}`, 'warning');
                      }
                    }}
                    className="bg-white border border-slate-200 text-slate-700 py-3 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors text-left px-4"
                  >
                    Inject Overspend Event
                  </button>
                  <button
                    onClick={() => {
                      const state = useAppStore.getState();
                      const account = state.accounts.find(a => a.type === 'checking') || state.accounts[0];
                      if (account) {
                        state.addTransaction({ dateTime: new Date().toISOString(), amountCents: 250000, merchantName: 'Employer Inc.', categoryId: state.categories[0]?.id || 'income', accountId: account.id, status: 'cleared' });
                        addToast('Paycheck deposited: $2,500', 'success');
                      }
                    }}
                    className="bg-white border border-slate-200 text-slate-700 py-3 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors text-left px-4"
                  >
                    Simulate Paycheck ($2,500)
                  </button>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
