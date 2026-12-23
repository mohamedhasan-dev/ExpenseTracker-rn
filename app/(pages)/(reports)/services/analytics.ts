import { startOfDay, addDays, startOfWeek, startOfMonth } from "@/services/date";
import type { Transaction } from "@/services/queries";
import { isIncome, toNumber } from "@/services/transactions";

export type AnalyticsPeriodPreset =
  | "this_week"
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "last_6_months"
  | "this_year"
  | "custom";

export interface DateWindow {
  from: Date;
  to: Date; // exclusive end
  label: string;
}

export interface PeriodComparisonRange {
  current: DateWindow;
  previous: DateWindow;
  preset: AnalyticsPeriodPreset;
}

/**
 * End of today (start of tomorrow local midnight)
 */
export const endOfToday = (d = new Date()) => {
  return addDays(startOfDay(d), 1);
};

/**
 * Formats a short friendly date range label e.g. "1 Nov – 21 Nov 2026"
 */
export const formatRangeDisplay = (from: Date, toExclusive: Date): string => {
  // toInclusive is 1 millisecond before exclusive or 1 day prior midnight
  const toInclusive = new Date(toExclusive.getTime() - 1);
  const fromDay = from.getDate();
  const toDay = toInclusive.getDate();
  const fromMonth = from.toLocaleDateString("en-IN", { month: "short" });
  const toMonth = toInclusive.toLocaleDateString("en-IN", { month: "short" });
  const fromYear = from.getFullYear();
  const toYear = toInclusive.getFullYear();

  if (fromYear === toYear) {
    if (fromMonth === toMonth) {
      if (fromDay === toDay) {
        return `${fromDay} ${fromMonth} ${fromYear}`;
      }
      return `${fromDay} – ${toDay} ${fromMonth} ${fromYear}`;
    }
    return `${fromDay} ${fromMonth} – ${toDay} ${toMonth} ${fromYear}`;
  }
  return `${fromDay} ${fromMonth} ${fromYear} – ${toDay} ${toMonth} ${toYear}`;
};

/**
 * Returns the current date window and matching previous baseline window.
 */
export function getPeriodRange(
  preset: AnalyticsPeriodPreset,
  customFrom?: Date,
  customTo?: Date,
  now = new Date(),
): PeriodComparisonRange {
  const todayStart = startOfDay(now);
  const tomorrowStart = addDays(todayStart, 1);

  switch (preset) {
    case "this_week": {
      const currentFrom = startOfWeek(now);
      const currentTo = tomorrowStart;
      const daysCount = Math.max(
        1,
        Math.round((currentTo.getTime() - currentFrom.getTime()) / 86_400_000),
      );
      const previousTo = currentFrom;
      const previousFrom = addDays(previousTo, -daysCount);
      return {
        preset,
        current: {
          from: currentFrom,
          to: currentTo,
          label: "This week",
        },
        previous: {
          from: previousFrom,
          to: previousTo,
          label: "Last week",
        },
      };
    }

    case "this_month": {
      const currentFrom = startOfMonth(now);
      const currentTo = tomorrowStart;
      // Equivalent month-to-date or full month comparison
      const previousMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const previousFrom = startOfMonth(previousMonthDate);
      // Compare up to the same day of last month
      const maxDayLastMonth = new Date(
        previousMonthDate.getFullYear(),
        previousMonthDate.getMonth() + 1,
        0,
      ).getDate();
      const targetDay = Math.min(now.getDate(), maxDayLastMonth);
      const previousTo = addDays(previousFrom, targetDay);

      return {
        preset,
        current: {
          from: currentFrom,
          to: currentTo,
          label: "This month",
        },
        previous: {
          from: previousFrom,
          to: previousTo,
          label: "Last month (same days)",
        },
      };
    }

    case "last_month": {
      const currentFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const currentTo = new Date(now.getFullYear(), now.getMonth(), 1);
      const previousFrom = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const previousTo = currentFrom;
      return {
        preset,
        current: {
          from: currentFrom,
          to: currentTo,
          label: "Last month",
        },
        previous: {
          from: previousFrom,
          to: previousTo,
          label: "Month prior",
        },
      };
    }

    case "last_3_months": {
      const currentFrom = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const currentTo = tomorrowStart;
      const previousFrom = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      const previousTo = currentFrom;
      return {
        preset,
        current: {
          from: currentFrom,
          to: currentTo,
          label: "Last 3 months",
        },
        previous: {
          from: previousFrom,
          to: previousTo,
          label: "Prior 3 months",
        },
      };
    }

    case "last_6_months": {
      const currentFrom = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      const currentTo = tomorrowStart;
      const previousFrom = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      const previousTo = currentFrom;
      return {
        preset,
        current: {
          from: currentFrom,
          to: currentTo,
          label: "Last 6 months",
        },
        previous: {
          from: previousFrom,
          to: previousTo,
          label: "Prior 6 months",
        },
      };
    }

    case "this_year": {
      const currentFrom = new Date(now.getFullYear(), 0, 1);
      const currentTo = tomorrowStart;
      const previousFrom = new Date(now.getFullYear() - 1, 0, 1);
      const previousTo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1);
      return {
        preset,
        current: {
          from: currentFrom,
          to: currentTo,
          label: "This year",
        },
        previous: {
          from: previousFrom,
          to: previousTo,
          label: "Last year (same period)",
        },
      };
    }

    case "custom":
    default: {
      const from = customFrom ? startOfDay(customFrom) : startOfMonth(now);
      const to = customTo ? addDays(startOfDay(customTo), 1) : tomorrowStart;
      const validFrom = from <= to ? from : to;
      const validTo = to >= from ? to : addDays(from, 1);
      const diffDays = Math.max(
        1,
        Math.round((validTo.getTime() - validFrom.getTime()) / 86_400_000),
      );
      const previousTo = validFrom;
      const previousFrom = addDays(previousTo, -diffDays);

      return {
        preset: "custom",
        current: {
          from: validFrom,
          to: validTo,
          label: formatRangeDisplay(validFrom, validTo),
        },
        previous: {
          from: previousFrom,
          to: previousTo,
          label: "Previous period",
        },
      };
    }
  }
}

export type TimeBucketGranularity = "daily" | "weekly" | "monthly";

export interface TimeBucket {
  key: string;
  label: string; // e.g. "12 Nov", "W42", "Oct"
  dateStart: Date;
  dateEnd: Date; // exclusive
  income: number;
  expense: number;
  net: number;
}

export interface CategoryBreakdownItem {
  id: string;
  name: string;
  icon: string;
  total: number;
  percentage: number; // 0 to 100
  percentageStr: string; // e.g. "34%" or "<1%"
  count: number;
}

export interface FinancialAnalyticsSummary {
  income: number;
  expense: number;
  netSavings: number;
  savingsRate: number; // percentage (0 to 100) or 0 if deficit / no income
  isDeficit: boolean;
  incomeChangePct: number | null; // vs previous period
  expenseChangePct: number | null; // vs previous period
  previousIncome: number;
  previousExpense: number;
  daysInPeriod: number;
  dailyAverageExpense: number;
}

export interface SpendingTrendData {
  buckets: TimeBucket[];
  peakBucket: TimeBucket | null;
  dailyAverageExpense: number;
  totalExpense: number;
  previousTotalExpense: number;
  expenseChangePct: number | null;
}

/**
 * Calculates percentage change between current and previous values.
 * Returns null if previous is 0.
 */
export const calculatePercentageChange = (
  current: number,
  previous: number,
): number | null => {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

/**
 * Aggregates transactions into financial summary comparing with previous period.
 */
export function calculateFinancialSummary(
  currentTransactions: Transaction[],
  previousTransactions: Transaction[],
  currentRange: DateWindow,
): FinancialAnalyticsSummary {
  let income = 0;
  let expense = 0;

  for (const t of currentTransactions) {
    const val = toNumber(t.amount);
    if (isIncome(t)) {
      income += val;
    } else {
      expense += val;
    }
  }

  let prevIncome = 0;
  let prevExpense = 0;
  for (const t of previousTransactions) {
    const val = toNumber(t.amount);
    if (isIncome(t)) {
      prevIncome += val;
    } else {
      prevExpense += val;
    }
  }

  income = Math.round(income * 100) / 100;
  expense = Math.round(expense * 100) / 100;
  prevIncome = Math.round(prevIncome * 100) / 100;
  prevExpense = Math.round(prevExpense * 100) / 100;

  const netSavings = Math.round((income - expense) * 100) / 100;
  const isDeficit = expense > income;

  let savingsRate = 0;
  if (income > 0 && !isDeficit) {
    savingsRate = Math.min(100, Math.max(0, Math.round((netSavings / income) * 100)));
  }

  const daysInPeriod = Math.max(
    1,
    Math.round(
      (currentRange.to.getTime() - currentRange.from.getTime()) / 86_400_000,
    ),
  );
  const dailyAverageExpense =
    expense > 0 ? Math.round((expense / daysInPeriod) * 100) / 100 : 0;

  return {
    income,
    expense,
    netSavings,
    savingsRate,
    isDeficit,
    incomeChangePct: calculatePercentageChange(income, prevIncome),
    expenseChangePct: calculatePercentageChange(expense, prevExpense),
    previousIncome: prevIncome,
    previousExpense: prevExpense,
    daysInPeriod,
    dailyAverageExpense,
  };
}

/**
 * Determines granularity according to duration in days.
 */
export function determineGranularity(days: number): TimeBucketGranularity {
  if (days <= 31) return "daily";
  if (days <= 180) return "weekly";
  return "monthly";
}

/**
 * Builds time buckets comparing income and expenses over the range.
 */
export function buildTimeBuckets(
  transactions: Transaction[],
  range: DateWindow,
): TimeBucket[] {
  const days = Math.max(
    1,
    Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000),
  );
  const granularity = determineGranularity(days);
  const buckets: TimeBucket[] = [];

  if (granularity === "daily") {
    // 1 bucket per calendar day
    const current = new Date(range.from);
    while (current < range.to) {
      const bucketStart = new Date(current);
      const bucketEnd = addDays(bucketStart, 1);
      const dayNum = bucketStart.getDate();
      const monthShort = bucketStart.toLocaleDateString("en-IN", { month: "short" });
      const label = days <= 7 ? `${bucketStart.toLocaleDateString("en-IN", { weekday: "short" })} ${dayNum}` : `${dayNum} ${monthShort}`;

      buckets.push({
        key: bucketStart.toISOString().slice(0, 10),
        label,
        dateStart: bucketStart,
        dateEnd: bucketEnd,
        income: 0,
        expense: 0,
        net: 0,
      });
      current.setDate(current.getDate() + 1);
    }
  } else if (granularity === "weekly") {
    // 1 bucket per 7 days or calendar week
    const current = new Date(range.from);
    let weekIndex = 1;
    while (current < range.to) {
      const bucketStart = new Date(current);
      const nextDate = addDays(bucketStart, 7);
      const bucketEnd = nextDate > range.to ? new Date(range.to) : nextDate;
      const startDay = bucketStart.getDate();
      const startMonth = bucketStart.toLocaleDateString("en-IN", { month: "short" });

      buckets.push({
        key: `W${weekIndex}_${bucketStart.toISOString().slice(0, 10)}`,
        label: `${startDay} ${startMonth}`,
        dateStart: bucketStart,
        dateEnd: bucketEnd,
        income: 0,
        expense: 0,
        net: 0,
      });
      weekIndex += 1;
      current.setDate(current.getDate() + 7);
    }
  } else {
    // monthly buckets
    const current = new Date(range.from.getFullYear(), range.from.getMonth(), 1);
    while (current < range.to) {
      const bucketStart = new Date(current);
      const nextMonth = new Date(current.getFullYear(), current.getMonth() + 1, 1);
      const bucketEnd = nextMonth > range.to ? new Date(range.to) : nextMonth;
      const label = bucketStart.toLocaleDateString("en-IN", { month: "short" });

      buckets.push({
        key: `${bucketStart.getFullYear()}-${String(bucketStart.getMonth() + 1).padStart(2, "0")}`,
        label,
        dateStart: bucketStart,
        dateEnd: bucketEnd,
        income: 0,
        expense: 0,
        net: 0,
      });
      current.setMonth(current.getMonth() + 1);
    }
  }

  // Populate transactions into matching buckets
  for (const t of transactions) {
    const tDate = new Date(t.date);
    if (tDate < range.from || tDate >= range.to) continue;

    const val = toNumber(t.amount);
    const bucket = buckets.find(
      (b) => tDate >= b.dateStart && tDate < b.dateEnd,
    );
    if (bucket) {
      if (isIncome(t)) {
        bucket.income += val;
      } else {
        bucket.expense += val;
      }
    }
  }

  // Clean rounding
  for (const b of buckets) {
    b.income = Math.round(b.income * 100) / 100;
    b.expense = Math.round(b.expense * 100) / 100;
    b.net = Math.round((b.income - b.expense) * 100) / 100;
  }

  return buckets;
}

/**
 * Aggregates category spending details for expense transactions only.
 */
export function calculateCategoryBreakdown(
  transactions: Transaction[],
): {
  categories: CategoryBreakdownItem[];
  totalExpense: number;
} {
  const map = new Map<string, { id: string; name: string; icon: string; total: number; count: number }>();
  let totalExpense = 0;

  for (const t of transactions) {
    if (isIncome(t)) continue;
    const val = toNumber(t.amount);
    totalExpense += val;
    const catId = t.category?.id ?? "uncategorised";
    const existing = map.get(catId) ?? {
      id: catId,
      name: t.category?.name ?? "Other",
      icon: t.category?.icon ?? "shape-outline",
      total: 0,
      count: 0,
    };
    existing.total += val;
    existing.count += 1;
    map.set(catId, existing);
  }

  totalExpense = Math.round(totalExpense * 100) / 100;

  const list: CategoryBreakdownItem[] = [...map.values()]
    .map((item) => {
      const total = Math.round(item.total * 100) / 100;
      const rawPct = totalExpense > 0 ? (total / totalExpense) * 100 : 0;
      let percentageStr = "0%";
      if (rawPct > 0 && rawPct < 1) {
        percentageStr = "<1%";
      } else {
        percentageStr = `${Math.round(rawPct)}%`;
      }
      return {
        ...item,
        total,
        percentage: rawPct,
        percentageStr,
      };
    })
    .sort((a, b) => b.total - a.total);

  return {
    categories: list,
    totalExpense,
  };
}

export interface AnalyticsInsight {
  id: string;
  type: "savings" | "deficit" | "trend" | "category" | "average" | "surge";
  title: string;
  description: string;
  icon: string;
  tone: "positive" | "negative" | "neutral" | "warning";
}

/**
 * Generates prioritized, non-fabricated dynamic insights from actual user data.
 */
export function generateSpendingInsights(
  summary: FinancialAnalyticsSummary,
  categoryBreakdown: { categories: CategoryBreakdownItem[]; totalExpense: number },
  periodLabel: string,
  previousPeriodLabel: string,
  amountFormatter: (val: number, options?: any) => string,
): AnalyticsInsight[] {
  const insights: AnalyticsInsight[] = [];

  // 1. Savings vs Deficit insight
  if (summary.income > 0) {
    if (summary.isDeficit) {
      const deficitAmount = summary.expense - summary.income;
      insights.push({
        id: "deficit",
        type: "deficit",
        title: "Overspending Alert",
        description: `Expenses exceeded income by ${amountFormatter(deficitAmount)} in ${periodLabel.toLowerCase()}.`,
        icon: "alert-circle-outline",
        tone: "negative",
      });
    } else if (summary.savingsRate > 0) {
      insights.push({
        id: "savings_rate",
        type: "savings",
        title: "Savings Rate",
        description: `You saved ${summary.savingsRate}% of your recorded income (${amountFormatter(summary.netSavings)}) in ${periodLabel.toLowerCase()}.`,
        icon: "shield-check-outline",
        tone: "positive",
      });
    }
  } else if (summary.expense > 0) {
    insights.push({
      id: "no_income",
      type: "deficit",
      title: "No Income Recorded",
      description: `Incurred ${amountFormatter(summary.expense)} in expenses without any recorded income.`,
      icon: "wallet-outline",
      tone: "warning",
    });
  }

  // 2. Period over Period Spending Trend
  if (
    summary.expenseChangePct !== null &&
    summary.previousExpense > 0 &&
    summary.expense > 0
  ) {
    const isIncrease = summary.expenseChangePct > 0;
    const absChange = Math.abs(summary.expenseChangePct);
    if (absChange >= 2) {
      insights.push({
        id: "period_trend",
        type: "trend",
        title: isIncrease ? "Spending Increased" : "Spending Decreased",
        description: isIncrease
          ? `Total spending is up ${absChange}% compared to ${previousPeriodLabel.toLowerCase()}.`
          : `Great job! You spent ${absChange}% less compared to ${previousPeriodLabel.toLowerCase()}.`,
        icon: isIncrease ? "trending-up" : "trending-down",
        tone: isIncrease ? "warning" : "positive",
      });
    }
  }

  // 3. Top Spending Category insight
  if (categoryBreakdown.categories.length > 0 && summary.expense > 0) {
    const topCat = categoryBreakdown.categories[0];
    const pct = Math.round((topCat.total / summary.expense) * 100);
    if (categoryBreakdown.categories.length === 1) {
      insights.push({
        id: "top_category_single",
        type: "category",
        title: "Single Expense Category",
        description: `All your expenses in this period are in ${topCat.name}.`,
        icon: "lightbulb-outline",
        tone: "neutral",
      });
    } else if (pct >= 40) {
      insights.push({
        id: "top_category_heavy",
        type: "category",
        title: "Heavy Category Concentration",
        description: `${topCat.name} accounts for ${pct}% of your total expenses (${amountFormatter(topCat.total)}).`,
        icon: "chart-pie",
        tone: "neutral",
      });
    } else {
      insights.push({
        id: "top_category_lead",
        type: "category",
        title: "Highest Spending Category",
        description: `${topCat.name} leads spending at ${amountFormatter(topCat.total)} (${pct}% of total).`,
        icon: "tag-outline",
        tone: "neutral",
      });
    }
  }

  // 4. Daily Spending Average
  if (summary.expense > 0 && summary.daysInPeriod > 1) {
    insights.push({
      id: "daily_average",
      type: "average",
      title: "Daily Spending Pace",
      description: `Your average daily expense is ${amountFormatter(summary.dailyAverageExpense)} across ${summary.daysInPeriod} days.`,
      icon: "calendar-clock",
      tone: "neutral",
    });
  }

  return insights;
}
