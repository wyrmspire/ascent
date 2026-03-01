'use client';

import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useState, useRef } from 'react';
import { ChevronRight, ChevronLeft, CheckCircle2, Target, Pencil, Check } from 'lucide-react';
import { Haptic } from '@/lib/haptics';
import { determineProfile } from '@/lib/profile-engine';
import { UserProfile, GoalType } from '@/lib/types';
import { buildUserScenario, computeBaselineCushion, UserBill } from '@/lib/scenario-builder';
import { AnalysisIllusionStep } from '@/components/AnalysisIllusionStep';

const SITUATIONS = [
  { id: 'paycheck-to-paycheck', label: "Living paycheck to paycheck", sub: "Every month is a close call" },
  { id: 'leaking', label: "Making decent money but it disappears", sub: "Not sure where it all goes" },
  { id: 'high-earner', label: "Earning well, lifestyle keeps pace", sub: "Big income, not much left over" },
  { id: 'rebuilding', label: "Climbing out of debt or a rough patch", sub: "Working to get back on track" },
  { id: 'new-grad', label: "Just starting out", sub: "New job, first real budget" },
];

const CONCERNS = [
  { id: 'bills', label: "I stress about upcoming bills" },
  { id: 'overspending', label: "I spend more than I mean to" },
  { id: 'no-savings', label: "I have nothing saved for emergencies" },
  { id: 'debt', label: "Debt is hanging over me" },
];

const TONES = [
  {
    id: 'Gentle',
    label: "Gentle",
    sub: "Encouraging and patient",
    sample: "\"You're doing better than you think. Let's take it one step at a time.\"",
  },
  {
    id: 'Direct',
    label: "Direct",
    sub: "Honest and clear",
    sample: "\"Here's what's actually happening with your money — no sugarcoating.\"",
  },
  {
    id: 'No BS',
    label: "No BS",
    sub: "Straight talk, no fluff",
    sample: "\"You're spending too much. Let's fix it. Here's how.\"",
  },
];

const FIRST_GOALS: { type: GoalType; title: string; description: string; targetValue: number }[] = [
  {
    type: 'safety-net-days',
    title: 'Build a 14-day safety net',
    description: 'Put 14 days between you and your next financial stress.',
    targetValue: 14,
  },
  {
    type: 'spending-cut',
    title: 'Spend $100 less on extras this month',
    description: 'Find $100 in lifestyle spending you can redirect.',
    targetValue: 100,
  },
  {
    type: 'triage-consistency',
    title: 'Clear new spending every day',
    description: 'Keep your review queue at zero — 7 days in a row.',
    targetValue: 7,
  },
];

const INCOME_PRESETS = [
  { label: '$2,000', cents: 200000 },
  { label: '$3,000', cents: 300000 },
  { label: '$4,000', cents: 400000 },
  { label: '$5,000', cents: 500000 },
  { label: '$6,500', cents: 650000 },
  { label: '$8,000+', cents: 800000 },
];

// Default bill cards users can toggle on/off
const DEFAULT_BILLS: (Omit<UserBill, 'id'> & { id: string; defaultCents: number })[] = [
  { id: 'rent', name: 'Rent / Mortgage', amountCents: 130000, defaultCents: 130000, category: 'Bills' },
  { id: 'car', name: 'Car Payment', amountCents: 35000, defaultCents: 35000, category: 'Bills' },
  { id: 'phone', name: 'Phone', amountCents: 8000, defaultCents: 8000, category: 'Bills' },
  { id: 'internet', name: 'Internet', amountCents: 6000, defaultCents: 6000, category: 'Bills' },
  { id: 'subscriptions', name: 'Subscriptions', amountCents: 5000, defaultCents: 5000, category: 'Bills' },
  { id: 'student-loan', name: 'Student Loan', amountCents: 25000, defaultCents: 25000, category: 'Debt' },
  { id: 'insurance', name: 'Health Insurance', amountCents: 20000, defaultCents: 20000, category: 'Bills' },
  { id: 'gym', name: 'Gym / Fitness', amountCents: 4000, defaultCents: 4000, category: 'Bills' },
];

// Steps:
// 0 - Welcome
// 1 - Income Capture (NEW)
// 2 - Bills Builder (NEW)
// 3 - Q1: Where are you at?
// 4 - Q2: What's weighing on you?
// 5 - Q3: How should I talk to you?
// 6 - Analysis Illusion (simulated bank sync)
// 7 - Time-Bleed demo (re-seeded with real cushion)
// 8 - Safety Net Goal
// 9 - Pick First Goal
// 10 - You're set!

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const { completeOnboarding, setStabilityTarget, loadScenario, loadCustomScenario, setProfile, setTone, addGoal } = useAppStore();
  const router = useRouter();

  // Income capture
  const [monthlyIncomeCents, setMonthlyIncomeCents] = useState(0);
  const [customIncomeInput, setCustomIncomeInput] = useState('');
  const [showCustomIncome, setShowCustomIncome] = useState(false);

  // Bills builder
  const [enabledBills, setEnabledBills] = useState<Set<string>>(new Set(['rent', 'phone']));
  const [billAmounts, setBillAmounts] = useState<Record<string, number>>(
    Object.fromEntries(DEFAULT_BILLS.map(b => [b.id, b.defaultCents]))
  );
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [editingBillInput, setEditingBillInput] = useState('');

  // Interview answers
  const [situation, setSituation] = useState('');
  const [concern, setConcern] = useState('');
  const [tonePreference, setTonePreference] = useState('');
  const [selectedTargetDays, setSelectedTargetDays] = useState(14);

  // Time-Bleed demo
  const [sliderValue, setSliderValue] = useState(0);
  const lastHapticValue = useRef(0);

  // Compute the user's actual bills list from enabled + amounts
  const activeBills: UserBill[] = DEFAULT_BILLS
    .filter(b => enabledBills.has(b.id))
    .map(b => ({ id: b.id, name: b.name, amountCents: billAmounts[b.id], category: b.category }));

  // Real cushion computed from user's income+bills (used by Time-Bleed slider)
  const baselineCushion = monthlyIncomeCents > 0
    ? computeBaselineCushion(monthlyIncomeCents, activeBills, situation || 'leaking')
    : 14;
  const currentCushion = Math.max(0, baselineCushion - (sliderValue / 500) * (baselineCushion * 0.5));

  const nextStep = () => { Haptic.LightTick(); setStep(s => s + 1); };
  const prevStep = () => { Haptic.LightTick(); setStep(s => Math.max(0, s - 1)); };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setSliderValue(val);
    if (Math.abs(val - lastHapticValue.current) >= 50) {
      val > 250 ? Haptic.HeavyThud() : Haptic.LightTick();
      lastHapticValue.current = val;
    }
  };

  const handleSelectIncome = (cents: number) => {
    Haptic.LightTick();
    setMonthlyIncomeCents(cents);
    setShowCustomIncome(false);
    nextStep();
  };

  const handleCustomIncome = () => {
    const parsed = parseFloat(customIncomeInput.replace(/[^0-9.]/g, ''));
    if (!isNaN(parsed) && parsed > 0) {
      handleSelectIncome(Math.round(parsed * 100));
    }
  };

  const toggleBill = (id: string) => {
    Haptic.LightTick();
    setEnabledBills(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startEditBill = (id: string) => {
    setEditingBillId(id);
    setEditingBillInput((billAmounts[id] / 100).toString());
  };

  const saveBillEdit = (id: string) => {
    const parsed = parseFloat(editingBillInput.replace(/[^0-9.]/g, ''));
    if (!isNaN(parsed) && parsed >= 0) {
      setBillAmounts(prev => ({ ...prev, [id]: Math.round(parsed * 100) }));
    }
    setEditingBillId(null);
  };

  const handleFinishInterview = (goalType: GoalType, goalTitle: string, goalTargetValue: number) => {
    Haptic.LightTick();

    const answers = { situation, concern, tonePreference };
    const profile = determineProfile(answers as UserProfile['interviewAnswers']);
    setProfile(profile);
    setTone(profile.coachTone);

    // Load real scenario if user entered income, otherwise fall back to profile scenario
    if (monthlyIncomeCents > 0) {
      const customScenario = buildUserScenario(
        monthlyIncomeCents,
        activeBills,
        situation,
        selectedTargetDays
      );
      loadCustomScenario(customScenario);
    } else {
      loadScenario(profile.scenarioId);
    }

    setStabilityTarget(selectedTargetDays);

    addGoal({
      type: goalType,
      title: goalTitle,
      description: FIRST_GOALS.find(g => g.type === goalType)?.description || '',
      cadence: goalType === 'triage-consistency' ? 'daily' : 'monthly',
      status: 'active',
      targetValue: goalTargetValue,
      currentValue: 0,
    });

    completeOnboarding();
    setStep(10);
  };

  const handleLoadScenario = (id: string) => {
    Haptic.LightTick();
    loadScenario(id);
    completeOnboarding();
    router.push('/home');
  };

  const totalBillsCents = activeBills.reduce((s, b) => s + b.amountCents, 0);

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 overflow-hidden">
      <AnimatePresence mode="wait">

        {/* ── Step 0: Welcome ── */}
        {step === 0 && (
          <motion.div
            key="step0"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6"
          >
            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              <h1 className="text-3xl font-medium tracking-tight mb-2">AscentControl</h1>
              <p className="text-slate-500 mb-12">Take control of your money.</p>

              <div className="space-y-4">
                <button
                  onClick={nextStep}
                  className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium tracking-wide hover:bg-slate-800 transition-colors flex justify-between items-center px-6"
                >
                  <span>Let&apos;s get started</span>
                  <ChevronRight size={20} />
                </button>

                <div className="pt-8 border-t border-slate-200">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-4">Or try a demo</p>
                  <div className="space-y-2">
                    {[
                      { id: 'tight-margin', label: 'Paycheck to Paycheck' },
                      { id: 'stabilizing', label: 'Stabilizing — making progress' },
                      { id: 'high-income', label: 'High Income, Lifestyle Creep' },
                      { id: 'rebuilt', label: 'Rebuilt — victory state' },
                      { id: 'new-grad', label: 'New Grad — just starting out' },
                      { id: 'freelancer', label: 'Freelancer — variable income' },
                      { id: 'debt-recovery', label: 'Climbing out of debt' },
                      { id: 'single-parent', label: 'Single Parent — lots going on' },
                    ].map(({ id, label }) => (
                      <button
                        key={id}
                        onClick={() => handleLoadScenario(id)}
                        className="w-full bg-white border border-slate-200 text-slate-700 py-3 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors text-left px-4"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-4 text-center">No bank connection needed. Everything stays private.</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 1: Income Capture ── */}
        {step === 1 && (
          <motion.div
            key="step1-income"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6"
          >
            <button onClick={prevStep} className="self-start p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-900 mb-4">
              <ChevronLeft size={20} />
            </button>

            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-500 mb-2">Step 1 of 2 — Your money</p>
              <h2 className="text-2xl font-medium tracking-tight mb-1">What&apos;s your take-home pay?</h2>
              <p className="text-slate-500 mb-8">Monthly, after taxes. Rough is fine.</p>

              {!showCustomIncome ? (
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {INCOME_PRESETS.map(({ label, cents }) => (
                    <button
                      key={label}
                      onClick={() => handleSelectIncome(cents)}
                      className="bg-white border border-slate-200 rounded-2xl p-4 text-left hover:border-indigo-400 hover:bg-indigo-50 transition-colors group"
                    >
                      <span className="text-xl font-medium text-slate-900 group-hover:text-indigo-900">{label}</span>
                      <span className="text-xs text-slate-400 block mt-0.5">/ month</span>
                    </button>
                  ))}
                  <button
                    onClick={() => setShowCustomIncome(true)}
                    className="col-span-2 bg-slate-100 border border-slate-200 rounded-2xl p-4 text-center text-sm font-medium text-slate-600 hover:bg-slate-200 transition-colors"
                  >
                    Enter my own amount
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-2xl">$</span>
                    <input
                      type="number"
                      value={customIncomeInput}
                      onChange={e => setCustomIncomeInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleCustomIncome()}
                      className="w-full bg-white border border-slate-200 rounded-2xl py-5 pl-10 pr-4 text-3xl font-light focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="0"
                      autoFocus
                      inputMode="numeric"
                    />
                  </div>
                  <button
                    onClick={handleCustomIncome}
                    disabled={!customIncomeInput}
                    className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium tracking-wide hover:bg-slate-800 transition-colors disabled:opacity-40"
                  >
                    That&apos;s my number
                  </button>
                  <button onClick={() => setShowCustomIncome(false)} className="w-full text-sm text-slate-500 hover:text-slate-900 py-2">
                    ← Back to presets
                  </button>
                </div>
              )}

              <p className="text-center text-xs text-slate-400 mt-4">This stays on your device. Nothing is sent anywhere.</p>
            </div>
          </motion.div>
        )}

        {/* ── Step 2: Bills Builder ── */}
        {step === 2 && (
          <motion.div
            key="step2-bills"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6 overflow-y-auto"
          >
            <button onClick={prevStep} className="self-start p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-900 mb-4 shrink-0">
              <ChevronLeft size={20} />
            </button>

            <div className="max-w-sm mx-auto w-full">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-500 mb-2">Step 2 of 2 — Your bills</p>
              <h2 className="text-2xl font-medium tracking-tight mb-1">What bills do you have?</h2>
              <p className="text-slate-500 mb-6">Tap to include. Tap the amount to edit.</p>

              <div className="space-y-2 mb-6">
                {DEFAULT_BILLS.map(bill => {
                  const isOn = enabledBills.has(bill.id);
                  const isEditing = editingBillId === bill.id;
                  return (
                    <div
                      key={bill.id}
                      className={`bg-white border rounded-2xl px-4 py-3 flex items-center gap-3 transition-all ${isOn ? 'border-slate-900' : 'border-slate-200 opacity-60'}`}
                    >
                      {/* Toggle */}
                      <button
                        onClick={() => toggleBill(bill.id)}
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${isOn ? 'bg-slate-900 border-slate-900' : 'bg-white border-slate-300'}`}
                      >
                        {isOn && <Check size={11} strokeWidth={3} className="text-white" />}
                      </button>

                      {/* Name */}
                      <button onClick={() => toggleBill(bill.id)} className="flex-1 text-left">
                        <span className={`font-medium ${isOn ? 'text-slate-900' : 'text-slate-500'}`}>{bill.name}</span>
                      </button>

                      {/* Amount */}
                      {isOn && (
                        isEditing ? (
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400">$</span>
                            <input
                              type="number"
                              value={editingBillInput}
                              onChange={e => setEditingBillInput(e.target.value)}
                              onBlur={() => saveBillEdit(bill.id)}
                              onKeyDown={e => e.key === 'Enter' && saveBillEdit(bill.id)}
                              className="w-20 text-right bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
                              autoFocus
                              inputMode="numeric"
                            />
                          </div>
                        ) : (
                          <button
                            onClick={() => startEditBill(bill.id)}
                            className="flex items-center gap-1 text-slate-600 hover:text-slate-900 group"
                          >
                            <span className="text-sm font-medium">${(billAmounts[bill.id] / 100).toLocaleString()}</span>
                            <Pencil size={12} className="text-slate-400 group-hover:text-slate-600" />
                          </button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Running total */}
              {activeBills.length > 0 && (
                <div className="bg-slate-900 text-white rounded-2xl px-5 py-4 flex justify-between items-center mb-6">
                  <span className="text-sm text-slate-400">{activeBills.length} bills / month</span>
                  <span className="text-xl font-medium">${(totalBillsCents / 100).toLocaleString()}</span>
                </div>
              )}

              <button
                onClick={nextStep}
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium tracking-wide hover:bg-slate-800 transition-colors"
              >
                {activeBills.length > 0 ? 'Looks right →' : 'Skip for now →'}
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Step 3: Where are you at? ── */}
        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6"
          >
            <button onClick={prevStep} className="self-start p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-900 mb-4">
              <ChevronLeft size={20} />
            </button>

            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-500 mb-2">Question 1 of 3</p>
              <h2 className="text-2xl font-medium tracking-tight mb-2">Where are you at right now?</h2>
              <p className="text-slate-500 mb-8">Pick the one that feels most like your situation.</p>

              <div className="space-y-3">
                {SITUATIONS.map(({ id, label, sub }) => (
                  <button
                    key={id}
                    onClick={() => { Haptic.LightTick(); setSituation(id); nextStep(); }}
                    className={`w-full p-4 rounded-2xl border text-left flex justify-between items-center transition-colors ${situation === id ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}
                  >
                    <div>
                      <p className="font-medium text-slate-900">{label}</p>
                      <p className="text-sm text-slate-500 mt-0.5">{sub}</p>
                    </div>
                    {situation === id && <div className="w-4 h-4 rounded-full bg-slate-900 shrink-0 ml-3" />}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 4: What's weighing on you? ── */}
        {step === 4 && (
          <motion.div
            key="step4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6"
          >
            <button onClick={prevStep} className="self-start p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-900 mb-4">
              <ChevronLeft size={20} />
            </button>

            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-500 mb-2">Question 2 of 3</p>
              <h2 className="text-2xl font-medium tracking-tight mb-2">What&apos;s weighing on you the most?</h2>
              <p className="text-slate-500 mb-8">This helps your coach focus on what matters.</p>

              <div className="space-y-3">
                {CONCERNS.map(({ id, label }) => (
                  <button
                    key={id}
                    onClick={() => { Haptic.LightTick(); setConcern(id); nextStep(); }}
                    className={`w-full p-4 rounded-2xl border text-left flex justify-between items-center transition-colors ${concern === id ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}
                  >
                    <p className="font-medium text-slate-900">{label}</p>
                    {concern === id && <div className="w-4 h-4 rounded-full bg-slate-900 shrink-0 ml-3" />}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 5: How should I talk to you? ── */}
        {step === 5 && (
          <motion.div
            key="step5"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6"
          >
            <button onClick={prevStep} className="self-start p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-900 mb-4">
              <ChevronLeft size={20} />
            </button>

            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-500 mb-2">Question 3 of 3</p>
              <h2 className="text-2xl font-medium tracking-tight mb-2">How should I talk to you?</h2>
              <p className="text-slate-500 mb-8">You can always change this later.</p>

              <div className="space-y-3">
                {TONES.map(({ id, label, sub, sample }) => (
                  <button
                    key={id}
                    onClick={() => { Haptic.LightTick(); setTonePreference(id); nextStep(); }}
                    className={`w-full p-4 rounded-2xl border text-left transition-colors ${tonePreference === id ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-medium text-slate-900">{label}</p>
                        <p className="text-xs text-slate-500">{sub}</p>
                      </div>
                      {tonePreference === id && <div className="w-4 h-4 rounded-full bg-slate-900 shrink-0 ml-3 mt-0.5" />}
                    </div>
                    <p className="text-xs text-slate-400 italic">{sample}</p>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 6: The Analysis Illusion (simulated bank sync) ── */}
        {step === 6 && (
          <AnalysisIllusionStep
            monthlyIncomeCents={monthlyIncomeCents}
            bills={activeBills}
            totalBillsCents={totalBillsCents}
            baselineCushion={baselineCushion}
            onComplete={nextStep}
          />
        )}

        {/* ── Step 7: When You Spend, Time Drains (re-seeded) ── */}
        {step === 7 && (
          <motion.div
            key="step6"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className={`flex-1 flex flex-col p-6 transition-colors duration-300 ${sliderValue > 250 ? 'bg-slate-100' : 'bg-slate-50'}`}
          >
            <button onClick={prevStep} className="self-start p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-900 mb-4">
              <ChevronLeft size={20} />
            </button>

            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              <h2 className="text-2xl font-medium tracking-tight mb-2">When You Spend, Time Drains</h2>
              <p className="text-slate-500 mb-10">Every dollar you spend shaves time off your safety net. Watch what happens.</p>

              <div className={`rounded-3xl p-8 mb-10 transition-colors duration-300 ${currentCushion < baselineCushion * 0.7 || baselineCushion === 0 ? 'bg-amber-100' : 'bg-emerald-50'}`}>
                <p className="text-sm font-medium uppercase tracking-wider text-slate-500 mb-2">Your Safety Net</p>
                <div className="flex items-baseline gap-2">
                  <motion.span
                    key={Math.floor(currentCushion * 10)}
                    initial={{ opacity: 0.5, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`text-6xl font-light tracking-tighter ${currentCushion < baselineCushion * 0.7 || baselineCushion === 0 ? 'text-amber-900' : 'text-slate-900'}`}
                  >
                    {currentCushion.toFixed(1)}
                  </motion.span>
                  <span className="text-xl text-slate-500 font-light">Days</span>
                </div>
                {monthlyIncomeCents > 0 && baselineCushion === 0 && (
                  <p className="text-xs text-amber-700 mt-2 font-medium">Your bills eat all of your cash right now — that&apos;s exactly why you&apos;re here.</p>
                )}
                {monthlyIncomeCents > 0 && baselineCushion > 0 && (
                  <p className="text-xs text-slate-500 mt-2">Based on your ${(monthlyIncomeCents / 100).toLocaleString()}/mo income</p>
                )}
              </div>


              <div className="space-y-4 mb-10">
                <div className="flex justify-between items-center text-sm font-medium">
                  <span className="text-slate-500">Try a purchase</span>
                  <span className="text-slate-900">${sliderValue}</span>
                </div>
                <input
                  type="range" min="0" max="500" step="10"
                  value={sliderValue}
                  onChange={handleSliderChange}
                  className="w-full accent-slate-900"
                />
              </div>

              <button
                onClick={nextStep}
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium tracking-wide hover:bg-slate-800 transition-colors"
              >
                Got it
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Step 8: Safety Net Goal ── */}
        {step === 8 && (
          <motion.div
            key="step7"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6"
          >
            <button onClick={prevStep} className="self-start p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-900 mb-4">
              <ChevronLeft size={20} />
            </button>

            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              <h2 className="text-2xl font-medium tracking-tight mb-2">Configure Your Safety Net</h2>
              <p className="text-slate-500 mb-8">
                If your income completely stopped tomorrow, how many days do you want to be able to survive before things get tight?
              </p>

              <div className="space-y-3 mb-12">
                {[
                  { days: 7, label: 'Starter', sub: 'Good place to begin' },
                  { days: 14, label: 'Recommended', sub: 'Two weeks of breathing room' },
                  { days: 30, label: 'Stretch Goal', sub: 'A full month of security' },
                ].map(({ days, label, sub }) => (
                  <button
                    key={days}
                    onClick={() => {
                      Haptic.LightTick();
                      setSelectedTargetDays(days);
                      nextStep();
                    }}
                    className="w-full bg-white border border-slate-200 p-4 rounded-2xl flex justify-between items-center hover:border-slate-400 transition-colors"
                  >
                    <div className="text-left">
                      <span className="font-medium text-slate-900 block">{days} Days</span>
                      <span className="text-xs text-slate-400">{sub}</span>
                    </div>
                    <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 9: Pick Your First Goal ── */}
        {step === 9 && (
          <motion.div
            key="step8"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6"
          >
            <button onClick={prevStep} className="self-start p-2 -ml-2 rounded-full text-slate-400 hover:text-slate-900 mb-4">
              <ChevronLeft size={20} />
            </button>

            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-4">
                <Target size={22} />
              </div>
              <h2 className="text-2xl font-medium tracking-tight mb-2">Pick your first goal</h2>
              <p className="text-slate-500 mb-8">You can change this any time in Settings.</p>

              <div className="space-y-3">
                {FIRST_GOALS.map((goal) => (
                  <button
                    key={goal.type}
                    onClick={() => handleFinishInterview(goal.type, goal.title, goal.targetValue)}
                    className="w-full bg-white border border-slate-200 p-4 rounded-2xl text-left flex justify-between items-center hover:border-indigo-400 transition-colors group"
                  >
                    <div>
                      <p className="font-medium text-slate-900 group-hover:text-indigo-900">{goal.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{goal.description}</p>
                    </div>
                    <ChevronRight size={16} className="text-slate-400 group-hover:text-indigo-500 shrink-0 ml-3" />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 10: You're all set ── */}
        {step === 10 && (
          <motion.div
            key="step9"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col p-6"
          >
            <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full text-center">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 size={32} />
              </div>
              <h2 className="text-2xl font-medium tracking-tight mb-2">You&apos;re all set.</h2>
              <p className="text-slate-500 mb-3">
                {monthlyIncomeCents > 0
                  ? `Your safety net is built from your real numbers — $${(monthlyIncomeCents / 100).toLocaleString()}/mo income and ${activeBills.length} bill${activeBills.length !== 1 ? 's' : ''}.`
                  : "Your safety net is ready. Let's see where you stand."}
              </p>
              {monthlyIncomeCents > 0 && (
                <p className="text-sm text-indigo-600 font-medium mb-10">
                  Starting cushion: ~{baselineCushion.toFixed(1)} days
                </p>
              )}
              {monthlyIncomeCents === 0 && <div className="mb-10" />}

              <button
                onClick={() => router.push('/home')}
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium tracking-wide hover:bg-slate-800 transition-colors"
              >
                Let&apos;s Go
              </button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
