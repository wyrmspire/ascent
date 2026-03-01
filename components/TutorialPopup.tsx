'use client';

import { motion, AnimatePresence } from 'motion/react';
import { X, Info } from 'lucide-react';
import { useState, useEffect } from 'react';

interface TutorialPopupProps {
  isOpen: boolean;
  title: string;
  description: string;
  onClose: () => void;
  onDoNotShowAgain: () => void;
}

export function TutorialPopup({ isOpen, title, description, onClose, onDoNotShowAgain }: TutorialPopupProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl overflow-hidden relative"
          >
            <button 
              onClick={onClose}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X size={20} />
            </button>

            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-4">
              <Info size={24} />
            </div>

            <h3 className="text-xl font-medium tracking-tight mb-2">{title}</h3>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              {description}
            </p>

            <div className="flex flex-col gap-3">
              <button 
                onClick={onClose}
                className="w-full bg-slate-900 text-white py-3.5 rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors"
              >
                OK, got it
              </button>
              <button 
                onClick={onDoNotShowAgain}
                className="w-full bg-white border border-slate-200 text-slate-600 py-3.5 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                Don&apos;t show again
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
