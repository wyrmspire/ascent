'use client';

import { useAppStore } from '@/lib/store';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'motion/react';
import { Plus, Search, Filter, CheckCircle2, X, Trash2, Edit3 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Haptic } from '@/lib/haptics';
import { Transaction } from '@/lib/types';
import { TutorialPopup } from '@/components/TutorialPopup';
import { useToast } from '@/components/Toast';

// ─── Swipeable triage card (sub-component) ────────────────────────────────────
interface SwipeCardProps {
  tx: Transaction;
  categories: { id: string; name: string }[];
  onApprove: (id: string, name: string) => void;
  onEdit: (tx: Transaction) => void;
}

function SwipeTriageCard({ tx, categories, onApprove, onEdit }: SwipeCardProps) {
  const x = useMotionValue(0);
  // Right drag → green approve overlay
  const approveOpacity = useTransform(x, [0, 80], [0, 1]);
  // Left drag → amber edit overlay
  const editOpacity = useTransform(x, [-80, 0], [1, 0]);
  const catName = categories.find(c => c.id === tx.categoryId)?.name || 'Uncategorized';
  const amountStr = `$${Math.abs(tx.amountCents / 100).toFixed(2)}`;

  const handleDragEnd = (_: unknown, info: { offset: { x: number } }) => {
    if (info.offset.x > 80) {
      onApprove(tx.id, tx.merchantName);
    } else if (info.offset.x < -80) {
      onEdit(tx);
    }
  };

  return (
    <motion.div
      drag="x"
      dragConstraints={{ left: -160, right: 160 }}
      dragElastic={{ left: 0.6, right: 0.6 }}
      onDragEnd={handleDragEnd}
      style={{ x }}
      animate={{ x: 0 }}
      exit={{ x: 300, opacity: 0, transition: { duration: 0.25 } }}
      className="absolute inset-0 bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none"
      whileTap={{ scale: 0.98 }}
    >
      {/* Approve overlay (right swipe) */}
      <motion.div
        style={{ opacity: approveOpacity }}
        className="absolute inset-0 bg-emerald-400/20 flex items-center justify-end pr-6 pointer-events-none"
      >
        <CheckCircle2 className="text-emerald-600" size={32} />
      </motion.div>

      {/* Edit overlay (left swipe) */}
      <motion.div
        style={{ opacity: editOpacity }}
        className="absolute inset-0 bg-amber-400/20 flex items-center pl-6 pointer-events-none"
      >
        <Edit3 className="text-amber-600" size={28} />
      </motion.div>

      {/* Card Content */}
      <div className="relative flex justify-between items-center h-full px-4 py-4">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900 text-base truncate">{tx.merchantName}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {format(new Date(tx.dateTime), 'MMM d')} · {catName}
          </p>
        </div>
        <div className="flex items-center gap-3 ml-4 flex-shrink-0">
          <span className="font-semibold text-slate-900 text-lg">{amountStr}</span>
        </div>
      </div>
    </motion.div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

export default function SpendPage() {
  const { transactions, categories, accounts, phaseState, approveTransaction, addTransaction, updateTransaction, deleteTransaction, tutorials, markTutorialSeen } = useAppStore();
  const { addToast } = useToast();
  const [isAdding, setIsAdding] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);

  // Search + filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  useEffect(() => {
    if (!tutorials.spendTriage) {
      const timer = setTimeout(() => setShowTutorial(true), 500);
      return () => clearTimeout(timer);
    }
  }, [tutorials.spendTriage]);

  const handleCloseTutorial = () => {
    setShowTutorial(false);
    markTutorialSeen('spendTriage');
  };

  // Form State
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [accountId, setAccountId] = useState('');

  useEffect(() => {
    if (isAdding && !editingTx) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAmount('');
      setMerchant('');
      setCategoryId(categories[0]?.id || '');
      setAccountId(accounts[0]?.id || '');
    } else if (editingTx) {
      setAmount((Math.abs(editingTx.amountCents) / 100).toString());
      setMerchant(editingTx.merchantName);
      setCategoryId(editingTx.categoryId);
      setAccountId(editingTx.accountId);
    }
  }, [isAdding, editingTx, categories, accounts]);

  const needsReview = transactions.filter(t => t.status === 'needs_review');

  // Apply search + category filter to cleared transactions
  const cleared = transactions.filter(t => {
    if (t.status !== 'cleared') return false;
    if (searchQuery && !t.merchantName.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (selectedCategories.length > 0 && !selectedCategories.includes(t.categoryId)) return false;
    return true;
  });

  const handleApprove = (id: string, merchantName: string) => {
    Haptic.LightTick();
    approveTransaction(id);
    addToast(`${merchantName} cleared ✓`, 'success');
  };

  const handleSave = () => {
    if (!amount || !merchant) return;

    const amountCents = -Math.abs(parseFloat(amount) * 100);
    const catName = categories.find(c => c.id === categoryId)?.name || 'Unknown';

    if (editingTx) {
      updateTransaction(editingTx.id, {
        amountCents,
        merchantName: merchant,
        categoryId,
        accountId,
      });
      addToast('Changes saved', 'success');
    } else {
      addTransaction({
        dateTime: new Date().toISOString(),
        amountCents,
        merchantName: merchant,
        categoryId,
        accountId,
        status: 'cleared'
      });
      addToast(`Logged $${Math.abs(parseFloat(amount)).toFixed(2)} at ${merchant}`, 'success');
    }

    Haptic.LightTick();
    closeSheet();
  };

  const handleDelete = () => {
    if (editingTx) {
      deleteTransaction(editingTx.id);
      addToast('Transaction removed', 'info');
      Haptic.HeavyThud();
      closeSheet();
    }
  };

  const closeSheet = () => {
    setIsAdding(false);
    setEditingTx(null);
  };

  const openEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setIsAdding(true);
  };

  const toggleCategoryFilter = (catId: string) => {
    setSelectedCategories(prev =>
      prev.includes(catId) ? prev.filter(id => id !== catId) : [...prev, catId]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategories([]);
    setShowSearch(false);
    setShowFilter(false);
  };

  const hasActiveFilters = searchQuery || selectedCategories.length > 0;

  return (
    <div className="p-6 space-y-6">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-medium tracking-tight">Spend</h1>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowSearch(s => !s); setShowFilter(false); }}
            className={`p-2 rounded-full transition-colors ${showSearch ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            <Search size={20} />
          </button>
          <button
            onClick={() => { setShowFilter(s => !s); setShowSearch(false); }}
            className={`p-2 rounded-full transition-colors ${showFilter || selectedCategories.length > 0 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            <Filter size={20} />
          </button>
        </div>
      </header>

      {/* Search Input */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by store name..."
              className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Filter Chips */}
      <AnimatePresence>
        {showFilter && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedCategories([])}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedCategories.length === 0
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                  }`}
              >
                All
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => toggleCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedCategories.includes(cat.id)
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active filter indicator */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Filters active</span>
          <button onClick={clearFilters} className="text-slate-900 font-medium underline underline-offset-2">Clear</button>
        </div>
      )}

      {/* ── Triage Card Stack ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">New Spending</h2>
          {needsReview.length > 0 && (
            <span className="text-xs text-slate-400 font-medium">{needsReview.length} to review</span>
          )}
        </div>

        <AnimatePresence mode="wait">
          {needsReview.length > 0 ? (
            <div key="stack" className="relative" style={{ height: needsReview.length === 1 ? 116 : 132 }}>

              {/* Peek card (second card in stack) */}
              {needsReview.length > 1 && (
                <div className="absolute inset-x-2 top-3 h-[108px] bg-white border border-slate-100 rounded-2xl shadow-sm scale-[0.97] origin-bottom" />
              )}

              {/* Active top card — swipeable */}
              <SwipeTriageCard
                key={needsReview[0].id}
                tx={needsReview[0]}
                categories={categories}
                onApprove={(id, name) => {
                  Haptic.Trill();
                  approveTransaction(id);
                  addToast(`${name} cleared ✓`, 'success');
                }}
                onEdit={(tx) => openEdit(tx)}
              />

              {/* Swipe hint labels */}
              <div className="flex justify-between mt-3 px-1">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Edit3 size={11} /> Edit
                </span>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  Keep it ✓ <CheckCircle2 size={11} />
                </span>
              </div>
            </div>
          ) : (
            <motion.div
              key="allclear"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', damping: 22, stiffness: 220 }}
              className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-slate-50 border border-emerald-100 rounded-2xl p-6 text-center shadow-sm"
            >
              {/* Soft glow ring */}
              <div className="absolute inset-0 rounded-2xl ring-1 ring-emerald-200/60 pointer-events-none" />
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: 'spring', damping: 18 }}
              >
                <CheckCircle2 className="mx-auto text-emerald-400 mb-3" size={36} />
              </motion.div>
              <p className="text-lg font-semibold text-slate-800 tracking-tight">All clear ✓</p>
              <p className="text-sm text-slate-500 mt-1 leading-snug">
                Every dollar accounted for.
                {phaseState.cleanStreakDays > 0 && (
                  <> You&apos;re on a <span className="font-semibold text-emerald-600">{phaseState.cleanStreakDays}-day</span> streak.</>
                )}
              </p>
              <p className="text-xs text-slate-400 mt-2 italic">Go enjoy your evening.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>


      {/* Transaction Feed */}
      <div className="space-y-4">
        <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">Recent</h2>
        {cleared.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">No transactions match your filter.</p>
        ) : (
          cleared.map(tx => (
            <div
              key={tx.id}
              onClick={() => openEdit(tx)}
              className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0 cursor-pointer hover:bg-slate-50 transition-colors -mx-2 px-2 rounded-xl"
            >
              <div>
                <p className="font-medium text-slate-900">{tx.merchantName}</p>
                <p className="text-xs text-slate-500">{format(new Date(tx.dateTime), 'MMM d')} · {categories.find(c => c.id === tx.categoryId)?.name || 'Uncategorized'}</p>
              </div>
              <span className="font-medium text-slate-900">${Math.abs(tx.amountCents / 100).toFixed(2)}</span>
            </div>
          ))
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => { setEditingTx(null); setIsAdding(true); }}
        className="fixed bottom-24 right-6 w-14 h-14 bg-slate-900 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-slate-800 transition-transform active:scale-95 z-40"
      >
        <Plus size={24} />
      </button>

      {/* Add/Edit Spend Bottom Sheet */}
      <AnimatePresence>
        {isAdding && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeSheet}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 z-50 shadow-2xl border-t border-slate-100"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-medium tracking-tight">{editingTx ? 'Edit Purchase' : 'Log a Purchase'}</h2>
                <div className="flex gap-2">
                  {editingTx && (
                    <button onClick={handleDelete} className="p-2 rounded-full bg-red-50 text-red-600 hover:bg-red-100">
                      <Trash2 size={20} />
                    </button>
                  )}
                  <button onClick={closeSheet} className="p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1 block">How much?</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl">$</span>
                    <input
                      type="number"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-4 pl-10 pr-4 text-2xl font-light focus:outline-none focus:ring-2 focus:ring-slate-900"
                      placeholder="0.00"
                      autoFocus={!editingTx}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-1 block">Where did you spend it?</label>
                  <input
                    type="text"
                    value={merchant}
                    onChange={e => setMerchant(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
                    placeholder="e.g. Whole Foods"
                  />
                </div>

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
                  className="w-full bg-slate-900 text-white py-4 rounded-2xl font-medium tracking-wide hover:bg-slate-800 transition-colors mt-4"
                >
                  {editingTx ? 'Update' : 'Log It'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <TutorialPopup
        isOpen={showTutorial}
        title="Stay On Top of Spending"
        description="New purchases show up here first. Take a second to review each one — it keeps you aware of where your money goes. Tap ✓ to clear them."
        onClose={handleCloseTutorial}
        onDoNotShowAgain={handleCloseTutorial}
      />
    </div>
  );
}
