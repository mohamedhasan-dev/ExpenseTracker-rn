import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import useTheme from "@/hooks/useTheme";
import ErrorBanner from "@/components/ErrorBanner";
import amount from "../services/amount";
import {
  useTransactions,
  errorMessage,
  staleDataMessage,
} from "@/services/queries";
import {
  AnalyticsPeriodPreset,
  getPeriodRange,
  formatRangeDisplay,
  calculateFinancialSummary,
  buildTimeBuckets,
  calculateCategoryBreakdown,
  generateSpendingInsights,
  type CategoryBreakdownItem,
  type TimeBucket,
} from "@/services/analytics";
import { startOfMonth, startOfDay } from "@/services/date";

import { AnalyticsDateFilter } from "@/components/reports/AnalyticsDateFilter";
import { FinancialSummaryCards } from "@/components/reports/FinancialSummaryCards";
import { IncomeExpenseComparison } from "@/components/reports/IncomeExpenseComparison";
import { CategoryExpenseDonut } from "@/components/reports/CategoryExpenseDonut";
import { SpendingTrends } from "@/components/reports/SpendingTrends";
import { TopCategoriesList } from "@/components/reports/TopCategoriesList";
import { SpendingInsights } from "@/components/reports/SpendingInsights";

const Reports = () => {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  // Period Preset & Custom Date state
  const [preset, setPreset] = useState<AnalyticsPeriodPreset>("this_month");
  const [customFrom, setCustomFrom] = useState<Date>(() =>
    startOfMonth(new Date()),
  );
  const [customTo, setCustomTo] = useState<Date>(() =>
    startOfDay(new Date()),
  );

  // Computed Date Windows (Current and Previous comparison period)
  const periodRange = useMemo(
    () => getPeriodRange(preset, customFrom, customTo),
    [preset, customFrom, customTo],
  );

  // Fetch transactions for the current period
  const currentQuery = useTransactions({
    from: periodRange.current.from.toISOString(),
    to: periodRange.current.to.toISOString(),
  });

  // Fetch transactions for previous period for comparisons and percentage changes
  const previousQuery = useTransactions({
    from: periodRange.previous.from.toISOString(),
    to: periodRange.previous.to.toISOString(),
  });

  const rawCurrentTransactions = currentQuery.data;
  const currentTransactions = useMemo(
    () => rawCurrentTransactions ?? [],
    [rawCurrentTransactions],
  );

  const rawPreviousTransactions = previousQuery.data;
  const previousTransactions = useMemo(
    () => rawPreviousTransactions ?? [],
    [rawPreviousTransactions],
  );

  // Pull to refresh: invalidate all relevant transaction and analytics queries
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    } finally {
      setRefreshing(false);
    }
  };

  // Financial summary: Income, Expense, Net Savings, Deficit, % changes
  const summary = useMemo(
    () =>
      calculateFinancialSummary(
        currentTransactions,
        previousTransactions,
        periodRange.current,
      ),
    [currentTransactions, previousTransactions, periodRange],
  );

  // Time Buckets for Income vs Expenses and Trend Line
  const timeBuckets = useMemo(
    () => buildTimeBuckets(currentTransactions, periodRange.current),
    [currentTransactions, periodRange],
  );

  // Category Breakdown for expenses
  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(currentTransactions),
    [currentTransactions],
  );

  // Dynamic Insights
  const insights = useMemo(
    () =>
      generateSpendingInsights(
        summary,
        categoryBreakdown,
        periodRange.current.label,
        periodRange.previous.label,
        amount,
      ),
    [summary, categoryBreakdown, periodRange],
  );

  const activeRangeDisplay = useMemo(
    () => formatRangeDisplay(periodRange.current.from, periodRange.current.to),
    [periodRange],
  );

  // Navigations to drill down
  const handleSelectCategory = (category: CategoryBreakdownItem) => {
    // Navigate into CategoryAnalytics
    router.push("/(pages)/(reports)/CategoryAnalytics" as any);
  };

  const handleSelectBucket = (bucket: TimeBucket) => {
    // Navigate to transaction list pre-filtered by date range if possible
    router.push("/Transactions" as any);
  };

  const handleExploreCategories = () => {
    router.push("/(pages)/(reports)/CategoryAnalytics" as any);
  };

  const hasError = currentQuery.isError || previousQuery.isError;
  const errorObj = currentQuery.error || previousQuery.error;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.surface}
        />
      }
    >
      {/* ── Screen Header ── */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Analytics</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Financial performance & breakdown
        </Text>
      </View>

      {/* ── Section A: Date Range & Filter Presets ── */}
      <AnalyticsDateFilter
        preset={preset}
        onSelectPreset={setPreset}
        customFrom={customFrom}
        customTo={customTo}
        onChangeCustomDates={(from, to) => {
          setCustomFrom(from);
          setCustomTo(to);
        }}
        activeRangeDisplay={activeRangeDisplay}
      />

      {/* Error Banner */}
      {hasError && (
        <ErrorBanner
          message={
            currentTransactions.length > 0
              ? staleDataMessage(errorObj)
              : errorMessage(errorObj, "Couldn't load complete analytics data.")
          }
          onRetry={onRefresh}
          retrying={refreshing}
        />
      )}

      {/* ── Section B: Financial Summary (Income, Expenses, Net Savings) ── */}
      <FinancialSummaryCards
        summary={summary}
        periodLabel={periodRange.previous.label}
      />

      {/* ── Section C: Income vs Expenses Chart ── */}
      <IncomeExpenseComparison
        buckets={timeBuckets}
        onSelectBucket={handleSelectBucket}
      />

      {/* ── Section D: Expense Breakdown (Donut Chart) ── */}
      <CategoryExpenseDonut
        categories={categoryBreakdown.categories}
        totalExpense={categoryBreakdown.totalExpense}
        onExploreMore={handleExploreCategories}
        onSelectCategory={handleSelectCategory}
      />

      {/* ── Section E: Spending Trends ── */}
      <SpendingTrends
        buckets={timeBuckets}
        dailyAverage={summary.dailyAverageExpense}
        totalExpense={summary.expense}
        previousTotalExpense={summary.previousExpense}
        expenseChangePct={summary.expenseChangePct}
        periodLabel={periodRange.current.label}
      />

      {/* ── Section F: Top Spending Categories ── */}
      <TopCategoriesList
        categories={categoryBreakdown.categories}
        totalExpense={categoryBreakdown.totalExpense}
        onSelectCategory={handleSelectCategory}
        onViewAll={handleExploreCategories}
      />

      {/* ── Section G: Dynamic Spending Insights ── */}
      <SpendingInsights insights={insights} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 16,
  },
  contentContainer: {
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    gap: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 13,
  },
});

export default Reports;
