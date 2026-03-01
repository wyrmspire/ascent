'use client';

import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { useToast } from '@/components/Toast';
import { Haptic } from '@/lib/haptics';

interface AddSpendSheetProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AddSpendSheet({ isOpen, onClose }: AddSpendSheetProps) {
    const { categories, accounts, addTransaction } = useAppStore();
    const { addToast } = useToast();

    const [amount, setAmount] = useState('');
    const [merchant, setMerchant] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [accountId, setAccountId] = useState('');

    // Reset form when sheet opens
    useEffect(() => {
        if (isOpen) {
            setAmount('');
            setMerchant('');
            setCategoryId(categories[0]?.id || '');
            setAccountId(accounts[0]?.id || '');
        }
    }, [isOpen, categories, accounts]);

    const handleSave = () => {
        if (!amount || !merchant) return;

        const amountCents = -Math.abs(parseFloat(amount) * 100);

        addTransaction({
            dateTime: new Date().toISOString(),
            amountCents,
            merchantName: merchant,
            categoryId,
            accountId,
            status: 'cleared',
        });

        addToast(`Logged $${Math.abs(parseFloat(amount)).toFixed(2)} at ${merchant}`, 'success');
        Haptic.LightTick();
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-50"
                    />

                    {/* Sheet */}
                    <motion.div
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 pb-28 z-50 shadow-2xl border-t border-slate-100"
                    >
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-medium tracking-tight">Log a Purchase</h2>
                            <button
                                onClick={onClose}
                                className="p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {/* Amount */}
                            <div>
                                <label className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1 block">
                                    How much?
                                </label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl">$</span>
                                    <input
                                        type="number"
                                        value={amount}
                                        onChange={e => setAmount(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-4 pl-10 pr-4 text-2xl font-light focus:outline-none focus:ring-2 focus:ring-slate-900"
                                        placeholder="0.00"
                                        autoFocus
                                        inputMode="decimal"
                                    />
                                </div>
                            </div>

                            {/* Where */}
                            <div>
                                <label className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1 block">
                                    Where did you spend it?
                                </label>
                                <input
                                    type="text"
                                    value={merchant}
                                    onChange={e => setMerchant(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
                                    placeholder="e.g. Whole Foods"
                                />
                            </div>

                            {/* Category + Account */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1 block">Category</label>
                                    <select
                                        value={categoryId}
                                        onChange={e => setCategoryId(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 font-medium focus:outline-none focus:ring-2 focus:ring-slate-900 appearance-none"
                                    >
                                        {categories.map(c => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1 block">Account</label>
                                    <select
                                        value={accountId}
                                        onChange={e => setAccountId(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 font-medium focus:outline-none focus:ring-2 focus:ring-slate-900 appearance-none"
                                    >
                                        {accounts.map(a => (
                                            <option key={a.id} value={a.id}>{a.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <button
                                onClick={handleSave}
                                disabled={!amount || !merchant}
                                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium tracking-wide hover:bg-slate-800 transition-colors mt-4 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                Log It
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
