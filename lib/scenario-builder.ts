import { Account, Category, Obligation, PhaseState, Transaction } from './types';
import { ScenarioData } from './scenarios';

export interface UserBill {
    id: string;
    name: string;
    amountCents: number;
    category: string;
}

/**
 * Given real user inputs, builds a full ScenarioData that can be loaded
 * into the store via loadCustomScenario(). The math is intentionally simple
 * and "forgiving" — we want the cushion to look real, not alarming.
 */
export function buildUserScenario(
    monthlyIncomeCents: number,
    bills: UserBill[],
    situation: string,
    stabilityTargetDays: number
): ScenarioData {
    const now = Date.now();

    // ── Liquidity ────────────────────────────────────────────────────────────
    const totalBillsCents = bills.reduce((s, b) => s + b.amountCents, 0);
    const discretionaryCents = Math.max(0, monthlyIncomeCents - totalBillsCents);

    const liquidRatio = situationLiquidRatio(situation);
    // Assume checking has enough to cover all bills + whatever discretionary cash they hold
    const checkingCents = totalBillsCents + Math.round(discretionaryCents * liquidRatio);

    // Small savings buffer
    const savingsRatio = situation === 'paycheck-to-paycheck' ? 0 : situation === 'rebuilding' ? 0.03 : 0.07;
    const savingsCents = Math.round(monthlyIncomeCents * savingsRatio);

    const accounts: Account[] = [
        {
            id: 'ua1',
            name: 'Checking',
            type: 'checking',
            balanceCents: checkingCents,
            liquidFlag: true,
            lastUpdatedAt: new Date().toISOString(),
        },
        ...(savingsCents > 0 ? [{
            id: 'ua2',
            name: 'Savings',
            type: 'savings' as const,
            balanceCents: savingsCents,
            liquidFlag: true,
            lastUpdatedAt: new Date().toISOString(),
        }] : []),
    ];

    // ── Obligations (from user's bills list) ────────────────────────────────
    // Stagger due dates across the month — first bill in 3 days, next in 8, etc.
    const obligations: Obligation[] = bills.map((b, i) => {
        const daysUntil = 3 + i * 5; // 3, 8, 13, 18, 23, 28 days out
        const dueDate = new Date(now + daysUntil * 86400000).toISOString();
        return {
            id: `uo${i + 1}`,
            name: b.name,
            amountCents: b.amountCents,
            dueDate,
            frequency: 'monthly' as const,
            isCore: true,
            nextDueDate: dueDate,
            category: b.category,
        };
    });

    // ── Categories ───────────────────────────────────────────────────────────
    // Core categories derived from income. Spending varies by situation.
    const spendRatio = situationSpendRatio(situation);
    // Build bill-based categories first
    const billCategories: Category[] = bills
        .filter(b => b.category !== 'General') // dedupe
        .slice(0, 4) // cap to avoid noise
        .map((b, i) => ({
            id: `uc_bill_${i}`,
            name: b.name,
            group: 'Bills' as const,
            cycle: 'monthly' as const,
            budgetedCents: b.amountCents,
            spentCents: b.amountCents, // bills are "paid" each month
            remainingCents: 0,
            isCoreExpense: true,
            colorKey: 'gray' as const,
        }));

    const remainingAfterBills = monthlyIncomeCents - totalBillsCents;
    const groceriesBudget = Math.round(remainingAfterBills * 0.18);
    const diningBudget = Math.round(remainingAfterBills * 0.12);
    const transportBudget = Math.round(remainingAfterBills * 0.08);
    const shoppingBudget = Math.round(remainingAfterBills * 0.07);

    const lifestyleCategories: Category[] = (
        [
            { id: 'uc_groc', name: 'Groceries', group: 'Essentials' as const, cycle: 'monthly' as const, budgetedCents: groceriesBudget, spentCents: Math.round(groceriesBudget * spendRatio * 0.85), isCoreExpense: true },
            { id: 'uc_dining', name: 'Dining Out', group: 'Lifestyle' as const, cycle: 'monthly' as const, budgetedCents: diningBudget, spentCents: Math.round(diningBudget * spendRatio * 1.1), isCoreExpense: false },
            { id: 'uc_transport', name: 'Transport', group: 'Essentials' as const, cycle: 'monthly' as const, budgetedCents: transportBudget, spentCents: Math.round(transportBudget * spendRatio * 0.75), isCoreExpense: true },
            { id: 'uc_shop', name: 'Shopping', group: 'Lifestyle' as const, cycle: 'monthly' as const, budgetedCents: shoppingBudget, spentCents: Math.round(shoppingBudget * spendRatio), isCoreExpense: false },
        ] as const
    ).map(c => {
        const remaining = c.budgetedCents - c.spentCents;
        const colorKey: 'red' | 'amber' | 'green' = remaining < 0 ? 'red' : remaining < c.budgetedCents * 0.15 ? 'amber' : 'green';
        return { ...c, remainingCents: remaining, colorKey };
    });

    const categories: Category[] = [...billCategories, ...lifestyleCategories];

    // ── Transactions ─────────────────────────────────────────────────────────
    // A handful of realistic recent transactions
    const transactions: Transaction[] = [
        {
            id: 'ut1',
            dateTime: new Date(now - 1 * 86400000).toISOString(),
            amountCents: -Math.round(groceriesBudget * 0.3),
            merchantName: 'Grocery Store',
            categoryId: 'uc_groc',
            accountId: 'ua1',
            source: 'mock',
            status: 'cleared',
        },
        {
            id: 'ut2',
            dateTime: new Date(now - 2 * 86400000).toISOString(),
            amountCents: -Math.round(diningBudget * 0.25),
            merchantName: 'Local Restaurant',
            categoryId: 'uc_dining',
            accountId: 'ua1',
            source: 'mock',
            status: 'cleared',
        },
        {
            id: 'ut3',
            dateTime: new Date(now).toISOString(),
            amountCents: -Math.round(shoppingBudget * 0.4),
            merchantName: 'Online Order',
            categoryId: 'uc_shop',
            accountId: 'ua1',
            source: 'mock',
            status: 'needs_review',
        },
    ];

    // ── PhaseState ───────────────────────────────────────────────────────────
    const phaseState: PhaseState = situationToPhaseState(situation, stabilityTargetDays);

    return {
        id: 'user-custom',
        name: 'My Finances',
        description: `Built from your real income and bills`,
        accounts,
        categories,
        obligations,
        transactions,
        phaseState,
    };
}

/**
 * Compute the real baseline cushion days from income and bills.
 * Used by the onboarding Time-Bleed slider so the demo number is meaningful.
 *
 * Formula: (liquid cash) / daily_burn_rate
 * daily_burn_rate = monthly_income / 30 (simplified: assumes full income covers burn)
 */
export function computeBaselineCushion(
    monthlyIncomeCents: number,
    bills: UserBill[],
    situation: string
): number {
    const totalBillsCents = bills.reduce((s, b) => s + b.amountCents, 0);
    const discretionaryCents = Math.max(0, monthlyIncomeCents - totalBillsCents);

    const liquidRatio = situationLiquidRatio(situation);
    // Assume starting checking perfectly covers bills + discretionary ratio
    const checkingCents = totalBillsCents + Math.round(discretionaryCents * liquidRatio);

    const savingsRatio = situation === 'paycheck-to-paycheck' ? 0 : situation === 'rebuilding' ? 0.03 : 0.07;
    const savingsCents = Math.round(monthlyIncomeCents * savingsRatio);

    // Total liquid cash
    const liquidCents = checkingCents + savingsCents;

    // Net after upcoming obligations
    const netCents = Math.max(0, liquidCents - totalBillsCents);

    // Daily burn = monthly spend / 30
    const monthlySpend = discretionaryCents > 0 ? discretionaryCents : monthlyIncomeCents * 0.35;
    const dailyBurnCents = Math.max(1, monthlySpend / 30);

    return Math.round((netCents / dailyBurnCents) * 10) / 10; // one decimal
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function situationLiquidRatio(situation: string): number {
    switch (situation) {
        case 'paycheck-to-paycheck': return 0.15;
        case 'rebuilding': return 0.20;
        case 'new-grad': return 0.25;
        case 'leaking': return 0.30;
        case 'high-earner': return 0.28;
        default: return 0.30;
    }
}

function situationSpendRatio(situation: string): number {
    switch (situation) {
        case 'paycheck-to-paycheck': return 0.95;
        case 'rebuilding': return 0.80;
        case 'new-grad': return 0.85;
        case 'leaking': return 0.90;
        case 'high-earner': return 0.92;
        default: return 0.80;
    }
}

function situationToPhaseState(situation: string, stabilityTargetDays: number): PhaseState {
    switch (situation) {
        case 'paycheck-to-paycheck':
            return { currentPhase: 1, cleanStreakDays: 2, allocationComplete: false, stabilityTargetDays, isStabilizing: true };
        case 'rebuilding':
            return { currentPhase: 1, cleanStreakDays: 8, allocationComplete: true, stabilityTargetDays, isStabilizing: false };
        case 'new-grad':
            return { currentPhase: 1, cleanStreakDays: 3, allocationComplete: false, stabilityTargetDays, isStabilizing: false };
        case 'leaking':
            return { currentPhase: 2, cleanStreakDays: 12, allocationComplete: true, stabilityTargetDays, isStabilizing: false };
        case 'high-earner':
            return { currentPhase: 2, cleanStreakDays: 5, allocationComplete: false, stabilityTargetDays, isStabilizing: false };
        default:
            return { currentPhase: 1, cleanStreakDays: 0, allocationComplete: false, stabilityTargetDays, isStabilizing: false };
    }
}
