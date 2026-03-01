'use client';

import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { UserBill } from '@/lib/scenario-builder';

interface AnalysisIllusionStepProps {
    monthlyIncomeCents: number;
    bills: UserBill[];
    totalBillsCents: number;
    baselineCushion: number;
    onComplete: () => void;
}

/** The 5 slides shown during "analysis" */
function buildSlides(params: {
    monthlyIncomeCents: number;
    bills: UserBill[];
    totalBillsCents: number;
    baselineCushion: number;
}) {
    const { monthlyIncomeCents, bills, totalBillsCents, baselineCushion } = params;
    const income = (monthlyIncomeCents / 100).toLocaleString('en-US', { maximumFractionDigits: 0 });
    const billCount = bills.length;
    const totalBills = (totalBillsCents / 100).toLocaleString('en-US', { maximumFractionDigits: 0 });
    const leftover = ((monthlyIncomeCents - totalBillsCents) / 100).toLocaleString('en-US', { maximumFractionDigits: 0 });

    // Find the biggest bill category
    const biggest = bills.length > 0
        ? bills.reduce((a, b) => a.amountCents > b.amountCents ? a : b)
        : null;

    return [
        {
            emoji: '🔍',
            headline: 'Sorting your finances...',
            detail: `$${income}/mo income · ${billCount} bill${billCount !== 1 ? 's' : ''} loaded`,
            sub: 'Crunching the numbers.',
        },
        {
            emoji: '📊',
            headline: `Whoa — $${totalBills}/mo in bills alone`,
            detail: biggest ? `${biggest.name} is your biggest at $${(biggest.amountCents / 100).toLocaleString()}` : 'That adds up fast.',
            sub: 'Every dollar has a destination.',
        },
        {
            emoji: '💰',
            headline: `That leaves about $${leftover}/mo`,
            detail: 'This is what you actually have to work with.',
            sub: 'The real number most people never see.',
        },
        {
            emoji: '🧮',
            headline: 'Calculating your safety net...',
            detail: `If income stopped tomorrow, you'd have about ${baselineCushion.toFixed(1)} days.`,
            sub: baselineCushion < 7
                ? 'That\'s tight — but that\'s why you\'re here.'
                : baselineCushion < 14
                    ? 'Not bad, but there\'s room to build.'
                    : 'You\'ve got a decent starting point.',
        },
        {
            emoji: '🚀',
            headline: 'Your profile is ready',
            detail: 'We built a custom plan based on your real numbers.',
            sub: 'Let\'s see what it looks like.',
        },
    ];
}

export function AnalysisIllusionStep({
    monthlyIncomeCents,
    bills,
    totalBillsCents,
    baselineCushion,
    onComplete,
}: AnalysisIllusionStepProps) {
    const slides = buildSlides({ monthlyIncomeCents, bills, totalBillsCents, baselineCushion });
    const [currentSlide, setCurrentSlide] = useState(0);
    const [done, setDone] = useState(false);

    // Auto-advance slides
    useEffect(() => {
        if (currentSlide < slides.length - 1) {
            const timer = setTimeout(() => setCurrentSlide(s => s + 1), 2200);
            return () => clearTimeout(timer);
        } else {
            // Final slide — show "continue" button after a beat
            const timer = setTimeout(() => setDone(true), 1200);
            return () => clearTimeout(timer);
        }
    }, [currentSlide, slides.length]);

    const slide = slides[currentSlide];

    return (
        <motion.div
            key="step6-analysis"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col p-6 bg-slate-900 text-white"
        >
            <div className="flex-1 flex flex-col justify-center items-center text-center max-w-sm mx-auto w-full">

                {/* Progress dots */}
                <div className="flex gap-2 mb-8">
                    {slides.map((_, i) => (
                        <motion.div
                            key={i}
                            animate={{
                                width: i === currentSlide ? 24 : 8,
                                backgroundColor: i <= currentSlide ? '#818cf8' : '#334155',
                            }}
                            className="h-2 rounded-full"
                            transition={{ duration: 0.3 }}
                        />
                    ))}
                </div>

                {/* Slide content */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentSlide}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.35 }}
                        className="space-y-4"
                    >
                        <span className="text-5xl block">{slide.emoji}</span>
                        <h2 className="text-2xl font-medium tracking-tight">{slide.headline}</h2>
                        <p className="text-slate-300 text-sm leading-relaxed">{slide.detail}</p>
                        <p className="text-slate-500 text-xs">{slide.sub}</p>
                    </motion.div>
                </AnimatePresence>

                {/* Loading spinner (visible until last slide) */}
                {!done && (
                    <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                        className="mt-8"
                    >
                        <Loader2 size={24} className="text-indigo-400" />
                    </motion.div>
                )}

                {/* Continue button (appears on final slide) */}
                <AnimatePresence>
                    {done && (
                        <motion.button
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            onClick={onComplete}
                            className="mt-8 w-full py-4 bg-indigo-600 text-white rounded-2xl font-medium text-sm hover:bg-indigo-500 transition-colors"
                        >
                            See your plan →
                        </motion.button>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}
