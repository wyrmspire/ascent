'use client';

import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence } from 'motion/react';
import { Delete, Moon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Haptic } from '@/lib/haptics';
import { useToast } from '@/components/Toast';
import { ParkedItemsList } from '@/components/ParkedItemsList';

/** The big keypad digits */
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];

export default function ImpactPage() {
  const { getCushionSnapshot, phaseState, parkItem } = useAppStore();
  const { addToast } = useToast();
  const snapshot = getCushionSnapshot();

  const [input, setInput] = useState('');
  const [parked, setParked] = useState(false);

  // Derived: what does this cost in days?
  const priceDollars = parseFloat(input) || 0;
  const priceCents = Math.round(priceDollars * 100);

  const { cushionDays, netCushionCents, dailyBurnCents } = snapshot;

  // Simulate one-time purchase impact
  const newNetCushion = netCushionCents - priceCents;
  const newCushionDays = dailyBurnCents > 0 ? Math.max(0, newNetCushion / dailyBurnCents) : cushionDays;
  const daysCost = cushionDays - newCushionDays;

  const severity = priceDollars > 0
    ? newCushionDays < 7 ? 'high'
      : newCushionDays < phaseState.stabilityTargetDays ? 'medium'
        : 'low'
    : 'none';

  // Haptic feedback when entering a significant amount
  useEffect(() => {
    if (priceDollars === 0) return;
    if (severity === 'high') Haptic.HeavyThud();
    else if (severity === 'medium') Haptic.LightTick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [severity]);

  const handleKey = (key: string) => {
    Haptic.LightTick();
    if (key === '⌫') {
      setInput(prev => prev.slice(0, -1));
      setParked(false);
      return;
    }
    if (key === '.' && input.includes('.')) return;
    if (input.length >= 7) return;
    setInput(prev => prev + key);
    setParked(false);
  };

  const handlePark = () => {
    if (!priceDollars) return;
    Haptic.Trill();
    parkItem('Reality Check Item', priceCents);
    setParked(true);
    setTimeout(() => {
      setInput('');
      setParked(false);
    }, 1800);
    addToast('Smart move. We parked it.', 'success');
  };

  // Color theme based on severity
  const bgScreen = severity === 'high' ? 'bg-red-950'
    : severity === 'medium' ? 'bg-amber-950'
      : severity === 'low' ? 'bg-slate-900'
        : 'bg-slate-950';

  const afterColor = severity === 'high' ? 'text-red-400'
    : severity === 'medium' ? 'text-amber-400'
      : 'text-emerald-400';

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${bgScreen}`}>

      {/* Header */}
      <div className="px-6 pt-12 pb-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Reality Check</p>
        <p className="text-sm text-slate-500">Type the price. We'll show you what it really costs.</p>
      </div>

      {/* The number display */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-4">

        {/* Input dollar amount — big */}
        <motion.div
          key={input}
          initial={{ scale: 0.97, opacity: 0.8 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center mb-6"
        >
          <span className="text-[72px] font-light tracking-tighter text-white leading-none">
            ${input || '0'}
          </span>
        </motion.div>

        {/* Cushion drop visualization */}
        <AnimatePresence>
          {priceDollars > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="text-center mb-6 w-full max-w-xs"
            >
              {/* The drop */}
              <div className="flex items-baseline justify-center gap-3 mb-2">
                <span className="text-3xl font-light text-slate-400 tracking-tight">{cushionDays.toFixed(1)}</span>
                <span className="text-slate-600 text-lg">→</span>
                <motion.span
                  key={newCushionDays.toFixed(1)}
                  initial={{ y: -8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className={`text-4xl font-light tracking-tight ${afterColor}`}
                >
                  {newCushionDays.toFixed(1)}
                </motion.span>
                <span className="text-slate-500 text-sm">days</span>
              </div>

              <p className="text-slate-400 text-sm">
                {daysCost > 0
                  ? `This shaves ${daysCost.toFixed(1)} day${daysCost >= 1.95 ? 's' : ''} off your safety net`
                  : `No impact on your safety net`}
              </p>

              {/* Severity message */}
              {severity !== 'low' && severity !== 'none' && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`mt-4 rounded-2xl px-4 py-3 text-sm font-medium ${severity === 'high'
                    ? 'bg-red-900/60 text-red-300'
                    : 'bg-amber-900/60 text-amber-300'
                    }`}
                >
                  {severity === 'high'
                    ? 'This might not be the right time.'
                    : `This would dip below your ${phaseState.stabilityTargetDays}-day goal.`}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Park / Sleep on it button */}
        <AnimatePresence>
          {priceDollars > 0 && !parked && (
            <div className="text-center mb-6">
              <motion.button
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                onClick={handlePark}
                className="inline-flex w-full justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl px-6 py-4 text-sm font-semibold transition-colors shadow-lg shadow-indigo-900/40 mb-2"
              >
                <Moon size={16} />
                Sleep on it for 48 hours
              </motion.button>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-slate-500"
              >
                We&apos;ll park this idea for you. If you still want it in 2 days, you can buy it then.
              </motion.p>
            </div>
          )}
          {parked && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 rounded-2xl px-6 py-3.5 text-sm font-semibold mb-6"
            >
              ✓ Parked. Good call.
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Keypad */}
      <div className="px-6 pb-8 grid grid-cols-3 gap-3">
        {KEYS.map((key) => (
          <button
            key={key}
            onClick={() => handleKey(key)}
            className={`rounded-2xl py-5 text-xl font-light transition-all active:scale-95 ${key === '⌫'
              ? 'col-span-1 text-slate-400 bg-slate-800/60 hover:bg-slate-700/60'
              : 'bg-slate-800/60 text-white hover:bg-slate-700/60'
              }`}
          >
            {key === '⌫' ? <Delete size={20} className="mx-auto" /> : key}
          </button>
        ))}
      </div>

      {/* Parked Items section */}
      <div className="px-6 pb-28 bg-slate-950 border-t border-slate-800/60 pt-4">
        <ParkedItemsList />
      </div>
    </div>
  );
}
