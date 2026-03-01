import { Account, Category, Obligation, PhaseState, Transaction } from './types';

export interface ScenarioData {
  id: string;
  name: string;
  description: string;
  accounts: Account[];
  categories: Category[];
  obligations: Obligation[];
  transactions: Transaction[];
  phaseState: PhaseState;
}

const defaultAccounts: Account[] = [
  { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 250000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
  { id: 'a2', name: 'Emergency Savings', type: 'savings', balanceCents: 100000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
  { id: 'a3', name: 'Credit Card', type: 'credit', balanceCents: -50000, liquidFlag: false, lastUpdatedAt: new Date().toISOString() },
];

const defaultCategories: Category[] = [
  { id: 'c1', name: 'Groceries', group: 'Essentials', cycle: 'monthly', budgetedCents: 60000, spentCents: 45000, remainingCents: 15000, isCoreExpense: true, colorKey: 'green' },
  { id: 'c2', name: 'Dining Out', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 20000, spentCents: 25000, remainingCents: -5000, isCoreExpense: false, colorKey: 'red' },
  { id: 'c3', name: 'Rent/Mortgage', group: 'Bills', cycle: 'monthly', budgetedCents: 150000, spentCents: 150000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
  { id: 'c4', name: 'Utilities', group: 'Bills', cycle: 'monthly', budgetedCents: 20000, spentCents: 15000, remainingCents: 5000, isCoreExpense: true, colorKey: 'green' },
  { id: 'c5', name: 'Amazon/Misc', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 10000, spentCents: 12000, remainingCents: -2000, isCoreExpense: false, colorKey: 'red' },
];

const defaultObligations: Obligation[] = [
  { id: 'o1', name: 'Car Insurance', amountCents: 12000, dueDate: new Date(Date.now() + 5 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 5 * 86400000).toISOString() },
  { id: 'o2', name: 'Internet', amountCents: 8000, dueDate: new Date(Date.now() + 12 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 12 * 86400000).toISOString() },
];

const defaultTransactions: Transaction[] = [
  { id: 't1', dateTime: new Date(Date.now() - 1 * 86400000).toISOString(), amountCents: -4500, merchantName: 'Whole Foods', categoryId: 'c1', accountId: 'a1', source: 'mock', status: 'cleared' },
  { id: 't2', dateTime: new Date(Date.now() - 2 * 86400000).toISOString(), amountCents: -8500, merchantName: 'Local Bistro', categoryId: 'c2', accountId: 'a3', source: 'mock', status: 'cleared' },
  { id: 't3', dateTime: new Date(Date.now() - 0 * 86400000).toISOString(), amountCents: -2499, merchantName: 'Amazon', categoryId: 'c5', accountId: 'a3', source: 'mock', status: 'needs_review' },
];

export const scenarios: Record<string, ScenarioData> = {
  'tight-margin': {
    id: 'tight-margin',
    name: 'Paycheck to Paycheck',
    description: 'Cushion Days: 3–6. Low checking, $0 savings. Multiple near-term obligations. Dining + Misc overspends.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 85000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a2', name: 'Savings', type: 'savings', balanceCents: 0, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a3', name: 'Credit Card', type: 'credit', balanceCents: -120000, liquidFlag: false, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: defaultCategories.map(c => ({ ...c, colorKey: c.remainingCents < 0 ? 'red' : 'amber' })) as Category[],
    obligations: [
      { id: 'o1', name: 'Rent', amountCents: 150000, dueDate: new Date(Date.now() + 2 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 2 * 86400000).toISOString() },
      { id: 'o2', name: 'Car Payment', amountCents: 35000, dueDate: new Date(Date.now() + 4 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 4 * 86400000).toISOString() },
    ],
    transactions: defaultTransactions,
    phaseState: { currentPhase: 1, cleanStreakDays: 2, allocationComplete: false, stabilityTargetDays: 14, isStabilizing: true },
  },

  'stabilizing': {
    id: 'stabilizing',
    name: 'Stabilizing',
    description: 'Cushion Days: 16–24. Clean streak: ~18 days. Bills covered, a few leakage categories.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 350000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a2', name: 'Savings', type: 'savings', balanceCents: 150000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: defaultCategories.map(c => ({ ...c, colorKey: c.remainingCents < 0 ? 'amber' : 'green' })) as Category[],
    obligations: defaultObligations,
    transactions: defaultTransactions,
    phaseState: { currentPhase: 2, cleanStreakDays: 18, allocationComplete: true, stabilityTargetDays: 14, isStabilizing: false },
  },

  'high-income': {
    id: 'high-income',
    name: 'High Income, No Control',
    description: 'Cushion Days: 9–12. Large weekend spikes. Big subscriptions. Allocation incomplete.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 800000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a3', name: 'Credit Card', type: 'credit', balanceCents: -450000, liquidFlag: false, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: [
      { id: 'c1', name: 'Dining Out', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 50000, spentCents: 85000, remainingCents: -35000, isCoreExpense: false, colorKey: 'red' },
      { id: 'c2', name: 'Shopping', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 30000, spentCents: 60000, remainingCents: -30000, isCoreExpense: false, colorKey: 'red' },
      { id: 'c3', name: 'Subscriptions', group: 'Bills', cycle: 'monthly', budgetedCents: 15000, spentCents: 15000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
    ],
    obligations: defaultObligations,
    transactions: defaultTransactions,
    phaseState: { currentPhase: 1, cleanStreakDays: 4, allocationComplete: false, stabilityTargetDays: 14, isStabilizing: false },
  },

  'rebuilt': {
    id: 'rebuilt',
    name: 'Rebuilt',
    description: 'Cushion Days: 60+. Everything allocated, clean streak strong. Victory state.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 500000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a2', name: 'High Yield Savings', type: 'savings', balanceCents: 1500000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: defaultCategories.map(c => ({ ...c, spentCents: c.budgetedCents * 0.5, remainingCents: c.budgetedCents * 0.5, colorKey: 'green' })) as Category[],
    obligations: defaultObligations,
    transactions: defaultTransactions,
    phaseState: { currentPhase: 4, cleanStreakDays: 85, allocationComplete: true, stabilityTargetDays: 20, isStabilizing: false },
  },

  'car-temptation': {
    id: 'car-temptation',
    name: 'Car Temptation',
    description: 'Same baseline as Stabilizing, but pre-filled Impact inputs for a car purchase.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 350000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a2', name: 'Savings', type: 'savings', balanceCents: 150000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: defaultCategories,
    obligations: defaultObligations,
    transactions: defaultTransactions,
    phaseState: { currentPhase: 2, cleanStreakDays: 18, allocationComplete: true, stabilityTargetDays: 14, isStabilizing: false },
  },

  'new-grad': {
    id: 'new-grad',
    name: 'New Grad',
    description: 'Cushion Days: ~5-8. Just started working, low income, student loans, some savings starting.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 230000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: [
      { id: 'c1', name: 'Groceries', group: 'Essentials', cycle: 'monthly', budgetedCents: 30000, spentCents: 28000, remainingCents: 2000, isCoreExpense: true, colorKey: 'amber' },
      { id: 'c2', name: 'Rent', group: 'Bills', cycle: 'monthly', budgetedCents: 90000, spentCents: 90000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
      { id: 'c3', name: 'Utilities', group: 'Bills', cycle: 'monthly', budgetedCents: 10000, spentCents: 7500, remainingCents: 2500, isCoreExpense: true, colorKey: 'green' },
      { id: 'c4', name: 'Transport', group: 'Essentials', cycle: 'monthly', budgetedCents: 15000, spentCents: 11000, remainingCents: 4000, isCoreExpense: true, colorKey: 'green' },
      { id: 'c5', name: 'Dining Out', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 8000, spentCents: 12000, remainingCents: -4000, isCoreExpense: false, colorKey: 'red' },
      { id: 'c6', name: 'Subscriptions', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 5000, spentCents: 5000, remainingCents: 0, isCoreExpense: false, colorKey: 'gray' },
    ],
    obligations: [
      { id: 'o1', name: 'Rent', amountCents: 90000, dueDate: new Date(Date.now() + 8 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 8 * 86400000).toISOString() },
      { id: 'o2', name: 'Student Loan', amountCents: 22000, dueDate: new Date(Date.now() + 12 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 12 * 86400000).toISOString() },
    ],
    transactions: [
      { id: 't1', dateTime: new Date(Date.now() - 1 * 86400000).toISOString(), amountCents: -4500, merchantName: 'Walmart', categoryId: 'c1', accountId: 'a1', source: 'mock', status: 'cleared' },
      { id: 't2', dateTime: new Date(Date.now() - 2 * 86400000).toISOString(), amountCents: -2800, merchantName: 'Uber Eats', categoryId: 'c5', accountId: 'a1', source: 'mock', status: 'needs_review' },
      { id: 't3', dateTime: new Date(Date.now() - 3 * 86400000).toISOString(), amountCents: -999, merchantName: 'Spotify', categoryId: 'c6', accountId: 'a1', source: 'mock', status: 'cleared' },
      { id: 't4', dateTime: new Date(Date.now() - 4 * 86400000).toISOString(), amountCents: -3500, merchantName: 'Shell Gas', categoryId: 'c4', accountId: 'a1', source: 'mock', status: 'cleared' },
    ],
    phaseState: { currentPhase: 1, cleanStreakDays: 3, allocationComplete: false, stabilityTargetDays: 7, isStabilizing: false },
  },

  'freelancer': {
    id: 'freelancer',
    name: 'Freelancer',
    description: 'Cushion Days: ~10-15. Variable income, longer 30-day safety target.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 150000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a2', name: 'Business Savings', type: 'savings', balanceCents: 90000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: [
      { id: 'c1', name: 'Home Office', group: 'Bills', cycle: 'monthly', budgetedCents: 20000, spentCents: 15000, remainingCents: 5000, isCoreExpense: true, colorKey: 'green' },
      { id: 'c2', name: 'Groceries', group: 'Essentials', cycle: 'monthly', budgetedCents: 50000, spentCents: 42000, remainingCents: 8000, isCoreExpense: true, colorKey: 'green' },
      { id: 'c3', name: 'Dining Out', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 30000, spentCents: 38000, remainingCents: -8000, isCoreExpense: false, colorKey: 'red' },
      { id: 'c4', name: 'Software & Tools', group: 'Bills', cycle: 'monthly', budgetedCents: 15000, spentCents: 15000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
      { id: 'c5', name: 'Health Insurance', group: 'Bills', cycle: 'monthly', budgetedCents: 40000, spentCents: 40000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
    ],
    obligations: [
      { id: 'o1', name: 'Rent', amountCents: 140000, dueDate: new Date(Date.now() + 6 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 6 * 86400000).toISOString() },
      { id: 'o2', name: 'Health Insurance', amountCents: 40000, dueDate: new Date(Date.now() + 10 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 10 * 86400000).toISOString() },
      { id: 'o3', name: 'Quarterly Taxes', amountCents: 180000, dueDate: new Date(Date.now() + 20 * 86400000).toISOString(), frequency: 'yearly' as const, isCore: true, nextDueDate: new Date(Date.now() + 20 * 86400000).toISOString() },
    ],
    transactions: [
      { id: 't1', dateTime: new Date(Date.now() - 1 * 86400000).toISOString(), amountCents: 240000, merchantName: 'Client Payment – Acme Corp', categoryId: 'c1', accountId: 'a1', source: 'mock', status: 'cleared' },
      { id: 't2', dateTime: new Date(Date.now() - 3 * 86400000).toISOString(), amountCents: -8500, merchantName: 'Whole Foods', categoryId: 'c2', accountId: 'a1', source: 'mock', status: 'cleared' },
      { id: 't3', dateTime: new Date(Date.now() - 4 * 86400000).toISOString(), amountCents: -6200, merchantName: 'Figma (Annual)', categoryId: 'c4', accountId: 'a1', source: 'mock', status: 'cleared' },
      { id: 't4', dateTime: new Date(Date.now() - 5 * 86400000).toISOString(), amountCents: -12000, merchantName: 'Rooftop Bar', categoryId: 'c3', accountId: 'a1', source: 'mock', status: 'needs_review' },
    ],
    phaseState: { currentPhase: 2, cleanStreakDays: 10, allocationComplete: true, stabilityTargetDays: 30, isStabilizing: false },
  },

  'high-income-v2': {
    id: 'high-income-v2',
    name: 'High Income, Lifestyle Inflation',
    description: 'Cushion Days: ~12-18. Makes great money but spends it all. Fragile despite high income.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 580000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: [
      { id: 'c1', name: 'Dining Out', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 60000, spentCents: 90000, remainingCents: -30000, isCoreExpense: false, colorKey: 'red' },
      { id: 'c2', name: 'Shopping', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 50000, spentCents: 75000, remainingCents: -25000, isCoreExpense: false, colorKey: 'red' },
      { id: 'c3', name: 'Subscriptions', group: 'Bills', cycle: 'monthly', budgetedCents: 30000, spentCents: 30000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
      { id: 'c4', name: 'Groceries', group: 'Essentials', cycle: 'monthly', budgetedCents: 40000, spentCents: 32000, remainingCents: 8000, isCoreExpense: true, colorKey: 'green' },
      { id: 'c5', name: 'Rent', group: 'Bills', cycle: 'monthly', budgetedCents: 220000, spentCents: 220000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
    ],
    obligations: [
      { id: 'o1', name: 'Luxury Car Payment', amountCents: 65000, dueDate: new Date(Date.now() + 9 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 9 * 86400000).toISOString() },
      { id: 'o2', name: 'Rent', amountCents: 220000, dueDate: new Date(Date.now() + 4 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 4 * 86400000).toISOString() },
    ],
    transactions: [
      { id: 't1', dateTime: new Date(Date.now() - 1 * 86400000).toISOString(), amountCents: -18500, merchantName: 'Nobu Restaurant', categoryId: 'c1', accountId: 'a1', source: 'mock', status: 'needs_review' },
      { id: 't2', dateTime: new Date(Date.now() - 2 * 86400000).toISOString(), amountCents: -34000, merchantName: 'Nordstrom', categoryId: 'c2', accountId: 'a1', source: 'mock', status: 'needs_review' },
      { id: 't3', dateTime: new Date(Date.now() - 3 * 86400000).toISOString(), amountCents: -1299, merchantName: 'Netflix', categoryId: 'c3', accountId: 'a1', source: 'mock', status: 'cleared' },
    ],
    phaseState: { currentPhase: 1, cleanStreakDays: 2, allocationComplete: false, stabilityTargetDays: 14, isStabilizing: false },
  },

  'debt-recovery': {
    id: 'debt-recovery',
    name: 'Climbing Out of Debt',
    description: 'Cushion Days: ~3-5. Significant debt, tight budget, every dollar counts.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 200000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a2', name: 'Emergency Fund', type: 'savings', balanceCents: 30000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a3', name: 'Credit Card', type: 'credit', balanceCents: -850000, liquidFlag: false, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: [
      { id: 'c1', name: 'Groceries', group: 'Essentials', cycle: 'monthly', budgetedCents: 30000, spentCents: 26000, remainingCents: 4000, isCoreExpense: true, colorKey: 'amber' },
      { id: 'c2', name: 'Rent', group: 'Bills', cycle: 'monthly', budgetedCents: 110000, spentCents: 110000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
      { id: 'c3', name: 'Car Insurance', group: 'Bills', cycle: 'monthly', budgetedCents: 12000, spentCents: 10000, remainingCents: 2000, isCoreExpense: true, colorKey: 'green' },
      { id: 'c4', name: 'Utilities', group: 'Bills', cycle: 'monthly', budgetedCents: 15000, spentCents: 14000, remainingCents: 1000, isCoreExpense: true, colorKey: 'amber' },
      { id: 'c5', name: 'Debt Payments', group: 'Essentials', cycle: 'monthly', budgetedCents: 30000, spentCents: 30000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
    ],
    obligations: [
      { id: 'o1', name: 'Credit Card Min.', amountCents: 25000, dueDate: new Date(Date.now() + 12 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 12 * 86400000).toISOString() },
      { id: 'o2', name: 'Rent', amountCents: 110000, dueDate: new Date(Date.now() + 14 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 14 * 86400000).toISOString() },
      { id: 'o3', name: 'Car Insurance', amountCents: 12000, dueDate: new Date(Date.now() + 18 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 18 * 86400000).toISOString() },
    ],
    transactions: [
      { id: 't1', dateTime: new Date(Date.now() - 1 * 86400000).toISOString(), amountCents: -3500, merchantName: 'Aldi', categoryId: 'c1', accountId: 'a1', source: 'mock', status: 'cleared' },
      { id: 't2', dateTime: new Date(Date.now() - 2 * 86400000).toISOString(), amountCents: -2200, merchantName: 'Dollar Tree', categoryId: 'c1', accountId: 'a1', source: 'mock', status: 'cleared' },
      { id: 't3', dateTime: new Date(Date.now() - 3 * 86400000).toISOString(), amountCents: -1200, merchantName: 'Gas Station', categoryId: 'c3', accountId: 'a1', source: 'mock', status: 'cleared' },
    ],
    phaseState: { currentPhase: 1, cleanStreakDays: 8, allocationComplete: true, stabilityTargetDays: 14, isStabilizing: false },
  },

  'single-parent': {
    id: 'single-parent',
    name: 'Single Parent',
    description: 'Cushion Days: ~6-9. Tight budget with kids. Irregular expenses make budgeting unpredictable.',
    accounts: [
      { id: 'a1', name: 'Main Checking', type: 'checking', balanceCents: 420000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
      { id: 'a2', name: 'Savings', type: 'savings', balanceCents: 50000, liquidFlag: true, lastUpdatedAt: new Date().toISOString() },
    ],
    categories: [
      { id: 'c1', name: 'Groceries', group: 'Essentials', cycle: 'monthly', budgetedCents: 70000, spentCents: 63000, remainingCents: 7000, isCoreExpense: true, colorKey: 'green' },
      { id: 'c2', name: 'Kids Activities', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 20000, spentCents: 18000, remainingCents: 2000, isCoreExpense: false, colorKey: 'green' },
      { id: 'c3', name: 'Childcare', group: 'Bills', cycle: 'monthly', budgetedCents: 80000, spentCents: 80000, remainingCents: 0, isCoreExpense: true, colorKey: 'gray' },
      { id: 'c4', name: 'Dining Out', group: 'Lifestyle', cycle: 'monthly', budgetedCents: 10000, spentCents: 14000, remainingCents: -4000, isCoreExpense: false, colorKey: 'red' },
      { id: 'c5', name: 'Medical', group: 'Essentials', cycle: 'monthly', budgetedCents: 10000, spentCents: 25000, remainingCents: -15000, isCoreExpense: true, colorKey: 'red' },
    ],
    obligations: [
      { id: 'o1', name: 'Rent', amountCents: 130000, dueDate: new Date(Date.now() + 5 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 5 * 86400000).toISOString() },
      { id: 'o2', name: 'Car Payment', amountCents: 35000, dueDate: new Date(Date.now() + 10 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 10 * 86400000).toISOString() },
      { id: 'o3', name: 'Childcare', amountCents: 80000, dueDate: new Date(Date.now() + 3 * 86400000).toISOString(), frequency: 'monthly', isCore: true, nextDueDate: new Date(Date.now() + 3 * 86400000).toISOString() },
    ],
    transactions: [
      { id: 't1', dateTime: new Date(Date.now() - 1 * 86400000).toISOString(), amountCents: -12000, merchantName: 'Target (School Supplies)', categoryId: 'c2', accountId: 'a1', source: 'mock', status: 'needs_review' },
      { id: 't2', dateTime: new Date(Date.now() - 2 * 86400000).toISOString(), amountCents: -15000, merchantName: 'Urgent Care Copay', categoryId: 'c5', accountId: 'a1', source: 'mock', status: 'needs_review' },
      { id: 't3', dateTime: new Date(Date.now() - 3 * 86400000).toISOString(), amountCents: -8500, merchantName: 'Costco', categoryId: 'c1', accountId: 'a1', source: 'mock', status: 'cleared' },
      { id: 't4', dateTime: new Date(Date.now() - 4 * 86400000).toISOString(), amountCents: -3200, merchantName: "McDonald's (kids dinner)", categoryId: 'c4', accountId: 'a1', source: 'mock', status: 'cleared' },
    ],
    phaseState: { currentPhase: 1, cleanStreakDays: 5, allocationComplete: false, stabilityTargetDays: 14, isStabilizing: false },
  },
};

export const getScenario = (id: string): ScenarioData => scenarios[id] || scenarios['stabilizing'];
