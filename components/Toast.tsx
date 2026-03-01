'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { create } from 'zustand';

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface Toast {
  id: string;
  message: string;
  variant: ToastVariant;
  duration: number;
}

interface ToastStore {
  toasts: Toast[];
  addToast: (message: string, variant?: ToastVariant, duration?: number) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (message, variant = 'info', duration = 3000) => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { id, message, variant, duration }],
    }));
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

// Convenience hook
export const useToast = () => {
  const { addToast } = useToastStore();
  return { addToast };
};

const variantConfig: Record<ToastVariant, { icon: React.ReactNode; border: string; bg: string; text: string }> = {
  success: {
    icon: <CheckCircle2 size={16} />,
    border: 'border-l-emerald-500',
    bg: 'bg-white',
    text: 'text-emerald-700',
  },
  info: {
    icon: <Info size={16} />,
    border: 'border-l-indigo-500',
    bg: 'bg-white',
    text: 'text-indigo-700',
  },
  warning: {
    icon: <AlertTriangle size={16} />,
    border: 'border-l-amber-500',
    bg: 'bg-white',
    text: 'text-amber-700',
  },
  error: {
    icon: <XCircle size={16} />,
    border: 'border-l-red-500',
    bg: 'bg-white',
    text: 'text-red-700',
  },
};

function ToastItem({ toast }: { toast: Toast }) {
  const { removeToast } = useToastStore();
  const config = variantConfig[toast.variant];

  useEffect(() => {
    const timer = setTimeout(() => removeToast(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, removeToast]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className={`flex items-start gap-3 rounded-2xl border border-l-4 ${config.border} border-slate-100 ${config.bg} shadow-lg px-4 py-3 min-w-[240px] max-w-[320px]`}
    >
      <span className={`mt-0.5 shrink-0 ${config.text}`}>{config.icon}</span>
      <p className="text-sm font-medium text-slate-900 flex-1 leading-snug">{toast.message}</p>
      <button
        onClick={() => removeToast(toast.id)}
        className="shrink-0 text-slate-400 hover:text-slate-600 transition-colors -mr-1"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}

export function ToastContainer() {
  const { toasts } = useToastStore();

  return (
    <div className="fixed bottom-24 left-0 right-0 z-[100] flex flex-col items-center gap-2 px-4 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
