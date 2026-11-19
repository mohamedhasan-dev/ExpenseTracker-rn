import type { Transaction } from "@/services/queries";
import { dayKey, formatDayHeading } from "@/services/date";

/** Old rows were saved lower-case, so compare case-insensitively */
export const isIncome = (t: Pick<Transaction, "type">) =>
  t.type.toLowerCase() === "income";

export const toNumber = (amount: string | number) => {
  const n = Number(amount);
  return Number.isFinite(n) ? n : 0;
};

export type CategoryTotal = {
  id: string;
  name: string;
  icon: string;
  total: number;
};

/** Income/expense totals and expense totals per category (largest first) */
export function summarize(transactions: Transaction[]) {
  let income = 0;
  let expense = 0;
  const byCategory = new Map<string, CategoryTotal>();

  for (const t of transactions) {
    const value = toNumber(t.amount);
    if (isIncome(t)) {
      income += value;
      continue;
    }
    expense += value;
    const key = t.category?.id ?? "uncategorised";
    const entry = byCategory.get(key) ?? {
      id: key,
      name: t.category?.name ?? "Other",
      icon: t.category?.icon ?? "shape-outline",
      total: 0,
    };
    entry.total += value;
    byCategory.set(key, entry);
  }

  return {
    income: Math.round(income * 100) / 100,
    expense: Math.round(expense * 100) / 100,
    expenseByCategory: [...byCategory.values()].sort(
      (a, b) => b.total - a.total,
    ),
  };
}

export type FinancialStatus =
  | "healthy"
  | "fully_spent"
  | "overspending"
  | "no_income"
  | "no_activity";

export type FinancialPosition = {
  income: number;
  expense: number;
  netCashFlow: number; // Income - Expense
  spendingPct: number | null; // (Expense / Income) * 100, or null if income <= 0
  spendingPctRounded: number | null;
  excessSpending: number; // Expense - Income when expense > income, else 0
  remainingIncome: number; // Income - Expense when income > expense, else 0
  status: FinancialStatus;
  progress: number; // 0 to 100 capped for visual progress bar
  statusLabel: string;
  statusDescription: string;
};

/**
 * Calculates financial position, health status, and overspending metrics.
 * Safely handles division by zero, empty states, and negative values.
 */
export function calculateFinancialPosition(
  rawIncome: number,
  rawExpense: number,
): FinancialPosition {
  const income = Math.max(
    0,
    Number.isFinite(rawIncome) ? Math.round(rawIncome * 100) / 100 : 0,
  );
  const expense = Math.max(
    0,
    Number.isFinite(rawExpense) ? Math.round(rawExpense * 100) / 100 : 0,
  );

  const netCashFlow = Math.round((income - expense) * 100) / 100;
  const excessSpending =
    expense > income ? Math.round((expense - income) * 100) / 100 : 0;
  const remainingIncome =
    income > expense ? Math.round((income - expense) * 100) / 100 : 0;

  let status: FinancialStatus;
  let spendingPct: number | null = null;
  let spendingPctRounded: number | null = null;
  let progress = 0;
  let statusLabel = "";
  let statusDescription = "";

  if (income === 0 && expense === 0) {
    status = "no_activity";
    statusLabel = "No activity";
    statusDescription = "No income or expenses recorded";
    progress = 0;
  } else if (income === 0 && expense > 0) {
    status = "no_income";
    statusLabel = "No income";
    statusDescription = "Expenses without recorded income";
    progress = 100;
  } else if (expense > income) {
    status = "overspending";
    spendingPct = (expense / income) * 100;
    spendingPctRounded = Math.round(spendingPct);
    statusLabel = "Overspending";
    statusDescription = `${spendingPctRounded}% of income spent`;
    progress = 100; // Visually capped at 100%
  } else if (expense === income) {
    status = "fully_spent";
    spendingPct = 100;
    spendingPctRounded = 100;
    statusLabel = "Fully spent";
    statusDescription = "100% of income spent";
    progress = 100;
  } else {
    // expense < income
    status = "healthy";
    spendingPct = (expense / income) * 100;
    spendingPctRounded = Math.round(spendingPct);
    statusLabel = "Healthy";
    statusDescription = `${spendingPctRounded}% of income spent`;
    progress = Math.min(100, Math.max(0, spendingPctRounded));
  }

  return {
    income,
    expense,
    netCashFlow,
    spendingPct,
    spendingPctRounded,
    excessSpending,
    remainingIncome,
    status,
    progress,
    statusLabel,
    statusDescription,
  };
}

export type CategorySpendingInsight = {
  highestCategory: CategoryTotal | null;
  highestPercentage: number;
  insightText: string | null;
};

/**
 * Identifies the highest-spending category and calculates its proportion
 * relative to total expenses (not income).
 */
export function getCategorySpendingInsight(
  categories: CategoryTotal[],
  totalExpense: number,
): CategorySpendingInsight {
  if (!categories || categories.length === 0 || totalExpense <= 0) {
    return {
      highestCategory: null,
      highestPercentage: 0,
      insightText: null,
    };
  }

  const highest = categories[0];
  if (!highest || highest.total <= 0) {
    return {
      highestCategory: null,
      highestPercentage: 0,
      insightText: null,
    };
  }

  const highestPercentage = Math.round((highest.total / totalExpense) * 100);

  let insightText: string;
  if (categories.length === 1) {
    insightText = `All expenses are in ${highest.name}`;
  } else if (highestPercentage >= 50) {
    insightText = `${highest.name} makes up ${highestPercentage}% of all expenses`;
  } else {
    insightText = `Highest spending: ${highest.name} (${highestPercentage}% of expenses)`;
  }

  return {
    highestCategory: highest,
    highestPercentage,
    insightText,
  };
}

export type TransactionTypeFilter = "All" | "Expense" | "Income";

export type TransactionFilter = {
  type: TransactionTypeFilter;
  categoryIds: string[]; // empty = any category
  paymentMethods: string[]; // empty = any method
  search: string;
};

/** Type tab + category + payment method + free-text search (description, category, method, amount) */
export function filterTransactions(
  transactions: Transaction[],
  filter: TransactionFilter,
) {
  const query = filter.search.trim().toLowerCase();
  return transactions.filter((t) => {
    if (filter.type !== "All" && isIncome(t) !== (filter.type === "Income")) {
      return false;
    }
    if (
      filter.categoryIds.length > 0 &&
      !filter.categoryIds.includes(t.category?.id ?? "")
    ) {
      return false;
    }
    if (
      filter.paymentMethods.length > 0 &&
      !filter.paymentMethods.includes(t.paymentMethod)
    ) {
      return false;
    }
    if (query) {
      const haystack = [t.description, t.category?.name, t.paymentMethod, t.amount]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export type DaySection = {
  key: string;
  title: string;
  income: number;
  expense: number;
  data: Transaction[];
};

/** Groups transactions (already newest first) into one section per local day */
export function groupByDay(transactions: Transaction[]): DaySection[] {
  const sections: DaySection[] = [];
  for (const t of transactions) {
    const date = new Date(t.date);
    const key = dayKey(date);
    let section = sections[sections.length - 1];
    if (!section || section.key !== key) {
      section = {
        key,
        title: formatDayHeading(date),
        income: 0,
        expense: 0,
        data: [],
      };
      sections.push(section);
    }
    section.data.push(t);
    if (isIncome(t)) section.income += toNumber(t.amount);
    else section.expense += toNumber(t.amount);
  }
  return sections;
}
